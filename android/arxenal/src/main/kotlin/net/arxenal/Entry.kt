package net.arxenal

import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.BasicSecureTextField
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.input.InputTransformation
import androidx.compose.foundation.text.input.KeyboardActionHandler
import androidx.compose.foundation.text.input.TextFieldLineLimits
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.TextObfuscationMode
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.autofill.ContentType
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.Role as Part
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.contentType
import androidx.compose.ui.semantics.editableText
import androidx.compose.ui.semantics.hintText
import androidx.compose.ui.semantics.isSensitiveData
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.textSelectionRange
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import net.arxenal.math.ByteParts
import net.arxenal.math.CodeParts
import net.arxenal.math.KeyLayout
import net.arxenal.math.KeyPage
import net.arxenal.math.LetterParts
import net.arxenal.math.Letters
import net.arxenal.math.Octets
import net.arxenal.math.Parts
import kotlin.math.abs
import kotlin.math.max
import kotlinx.coroutines.flow.drop

/** Whether a text will do, for the `validate` of a field. */
@Immutable
public data class Verdict(
    /** It will do. */
    val valid: Boolean = true,
    /** Why not, in words for a person. Left out, those of the reason. */
    val why: String = "",
    /** The id of the reason, from `reasons.json` in the catalogue or an app's own. Left out, it is `not_valid`. */
    val id: String = "",
)

/**
 * A field that text can be typed into. On a stage with a [Stage.systemKeyboard], a tap puts the text field of the system in
 * it, with its keyboard and whatever fills in passwords. Without one, the keyboard of the kit opens in a sheet.
 */
@Stable
public abstract class TypingState<O : ArxFieldOptions, V : Any> internal constructor(initial: O, begins: String?) :
    FieldState<O, V>(initial, begins) {
    private var sheet by mutableStateOf<ArxSheetState?>(null)

    // The text field of the system is in it, with the caret here at first
    private var editing by mutableStateOf(false)
    private var from = 0

    internal abstract val layout: KeyLayout
    internal abstract val into: Typing
    internal open val firstPage: KeyPage get() = KeyPage.Letters

    // What the system's text field has in it, and what a person makes of that
    internal abstract val draft: String

    internal abstract fun edit(text: String)

    // Shown while there is nothing in it. Who doesn't see it hears it as a hint, after the name and the value
    internal open val prompt: String get() = ""

    // What it is for, for whatever fills it in
    internal open val content: ContentType? get() = null

    // The system's text field is only there for its keyboard: what is typed shows in the parts
    internal open val behindParts: Boolean get() = false

    // Its letters become others, or go. An input method composes a word and sends all of it again with each letter: if the field changed that meanwhile, the
    // method would write it a second time. So what it composes stays as it is until that is done, and only what is made of it counts
    internal open val takesRaw: Boolean get() = false

    /** Whether its keyboard is open. */
    public val typing: Boolean get() = editing || sheet?.let { it in stage?.floating.orEmpty() } ?: false

    // Before a keyboard opens
    internal open fun beginTyping() = Unit

    internal fun open(caret: Int, on: Int = 0) {
        val stage = stage ?: return
        if (typing || !usable) return
        // What let go on the way may have covered it, or taken it away
        stage.go(this, on, false) { openHere(stage, caret) }
    }

    private fun openHere(stage: Stage, caret: Int) {
        if (typing) return
        stage.typing?.stopTyping()
        beginTyping()
        if (stage.systemKeyboard) {
            from = caret
            passed = null
            editing = true
            stage.typing = this
        } else {
            sheet = openKeyboard(into, layout, caret, firstPage, ::typingEnded)
        }
        changed()
    }

    // Its keyboard is gone, whoever closed that
    internal open fun typingEnded() = Unit

    // Takes the system's text field away again
    internal fun stopTyping() {
        if (!editing) return
        editing = false
        if (stage?.typing === this) stage?.typing = null
        typingEnded()
        changed()
    }

    // What is pasted into a field of parts takes the place of all that is there, if it is a value
    internal fun wholeOf(more: String, before: String, write: (String) -> String): String? {
        val all = more.trim(::isSpace)
        if (all.isEmpty()) return before
        val why = whyNot(all) ?: return write(all)
        refuse(why)
        return null
    }

    // The same from the system. What fills in codes gives all of it, also when a part of it is there already
    internal fun filledIn(more: String, before: String, at: Int, write: (String) -> String): String? {
        val all = before.substring(0, at) + more + before.substring(at)
        return if (whyNot(more.trim(::isSpace)) != null && whyNot(all) == null) write(all) else wholeOf(more, before, write)
    }

    // The key for done
    private fun finish() {
        if (!into.typedFine) return // It says why
        stopTyping()
        into.takeDone()
    }

    // Nobody types into what can't be used any more
    override fun reachChanged() {
        if (inReach) return
        stopTyping()
        sheet?.close()
    }

    override fun removed() {
        stopTyping()
        sheet?.close()
        sheet = null
    }

    override val covered: Boolean get() = editing && !behindParts

    // The text field of the system is in it
    internal val edits: Boolean get() = editing

    override fun contentBox(width: Float): Box? = if (editing) inside(width) else null

    @Composable
    override fun Present(
        options: O,
        modifier: Modifier,
        reach: Reach,
        values: Values,
        content: (@Composable () -> Unit)?,
    ) {
        super.Present(options, modifier, reach, values, if (editing) ({ SystemField() }) else null)
    }

    // What the system's text field may have in it, of what somebody typed
    internal abstract fun cleaned(text: String): String

    // The same if all of `more` came at once, before the letter `at` of what there was. Null if it isn't taken, and then it says why
    internal abstract fun pasted(before: String, at: Int, more: String): String?

    // The same from the system, which doesn't say whether somebody pasted it or its keyboard completed a word
    internal open fun given(before: String, at: Int, more: String): String? = pasted(before, at, more)

    internal open fun hasRoomFor(text: String): Boolean = true

    @Composable
    private fun SystemField() {
        val t = theme
        val ground = controlLook(t, if (t.skin.oneBit) Variant.Outline else Variant.Soft, Tone.Neutral, Now(), behind)
        val asker = remember { FocusRequester() }
        // Not saved with the activity, as it may be secret
        val field = remember {
            TextFieldState(draft, TextRange(draft.offsetByCodePoints(0, from.coerceIn(0, Letters.count(draft)))))
        }
        var had by remember { mutableStateOf(false) }
        LaunchedEffect(asker) { asker.requestFocus() }
        LaunchedEffect(field) {
            snapshotFlow { field.text.toString() to field.composition }.drop(1).collect { (text, composes) ->
                typed(field)
                if (!takesRaw || composes != null) return@collect
                val fine = cleaned(text)
                val caret = cleaned(text.substring(0, field.selection.start)).length
                if (fine != text) field.edit {
                    replace(0, length, fine)
                    selection = TextRange(caret.coerceAtMost(length))
                }
            }
        }
        // What the app says is so, also while somebody types
        LaunchedEffect(draft) {
            val text = field.text.toString()
            // What it was told last is so, but somebody has typed on since then: that comes next
            val onItsWay = draft == passed && text != passed
            if (draft != (if (takesRaw) cleaned(text) else text) && !onItsWay) field.setTextAndPlaceCursorAtEnd(draft)
        }
        // The next field has them by now, if somebody went on to that
        DisposableEffect(this) { onDispose { stage?.run { if (typing == null || typing === this@TypingState) takeKeys() } } }
        val modifier = Modifier
            .fillMaxWidth()
            .alpha(if (behindParts) 0f else 1f)
            .focusRequester(asker)
            .onFocusChanged { if (it.isFocused) had = true else if (had) stopTyping() }
            .semantics {
                contentDescription = called
                val prompt = this@TypingState.prompt
                if (field.text.isEmpty() && isEmpty && prompt.isNotEmpty()) hintText = prompt
                // What is typed is theirs, and no program's that only looks at the screen
                if (into.secret && !into.hides) isSensitiveData = true
                this@TypingState.content?.let { contentType = it }
                // The secure text field of Compose tells every accessibility service what is in it, in plain letters. Here they hear that there is
                // something, always as long
                if (into.hides) {
                    val dots = if (field.text.isEmpty()) 0 else SOME
                    editableText = AnnotatedString(DOT.repeat(dots))
                    textSelectionRange = TextRange(dots)
                }
            }
        val style = t.body.style.copy(color = if (behindParts) Color.Transparent else ground.ink)
        val cursor = SolidColor(if (behindParts) Color.Transparent else t.on(if (ground.filled) ground.fill else behind).focus)
        val keys = KeyboardOptions(
            autoCorrectEnabled = layout == KeyLayout.Text && !into.secret,
            keyboardType = keyboardOf(layout, into.hides),
            imeAction = ImeAction.Done,
        )
        val clean = InputTransformation {
            val before = originalText.toString()
            val wanted = asCharSequence().toString()
            val came = came(before, originalSelection, wanted)
            // Whoever types gives one letter after the other. More at once came from somewhere else, such as a paste
            if (Letters.count(came.more) <= 1 || field.composition != null) {
                val fine = if (takesRaw) wanted else cleaned(wanted)
                if (!hasRoomFor(wanted)) revertAllChanges() else if (fine != wanted) replace(0, length, fine)
            } else {
                val to = given(came.rest, came.at, came.more)
                if (to == null) revertAllChanges() else if (to != wanted) replace(0, length, to)
            }
        }
        val done = KeyboardActionHandler {
            typed(field)
            finish()
        }
        Frame(Modifier.fillMaxSize(), contentAlignment = Alignment.CenterStart) {
            if (into.hides) {
                BasicSecureTextField(
                    state = field,
                    modifier = modifier,
                    inputTransformation = clean,
                    textStyle = style,
                    keyboardOptions = keys,
                    onKeyboardAction = done,
                    cursorBrush = cursor,
                    textObfuscationMode = if (into.reveals) TextObfuscationMode.Visible else TextObfuscationMode.Hidden,
                )
            } else {
                BasicTextField(
                    state = field,
                    modifier = modifier,
                    inputTransformation = clean,
                    textStyle = style,
                    keyboardOptions = keys,
                    onKeyboardAction = done,
                    lineLimits = TextFieldLineLimits.SingleLine,
                    cursorBrush = cursor,
                )
            }
        }
    }

    // The last text of the system's field that came here
    private var passed: String? = null

    private fun typed(field: TextFieldState) {
        val text = field.text.toString()
        passed = text
        if (editing && text != draft) edit(text)
    }

    private companion object {
        const val DOT = "\u2022"
        const val SOME = 8

        // What is new in a text, and what it went into
        class Came(val rest: String, val at: Int, val more: String)

        fun came(before: String, selection: TextRange, wanted: String): Came {
            // In place of what was marked, as typing and pasting do
            val rest = before.removeRange(selection.min, selection.max)
            val count = wanted.length - rest.length
            if (count >= 0 && wanted.removeRange(selection.min, selection.min + count) == rest) {
                return Came(rest, selection.min, wanted.substring(selection.min, selection.min + count))
            }
            // Elsewhere: one letter, or another text
            val same = before.commonPrefixWith(wanted).length
            val end = before.substring(same).commonSuffixWith(wanted.substring(same)).length
            val more = wanted.substring(same, wanted.length - end)
            return if (Letters.count(more) <= 1) Came(before.removeRange(same, before.length - end), same, more) else Came("", 0, wanted)
        }

        fun keyboardOf(layout: KeyLayout, secret: Boolean): KeyboardType = when (layout) {
            KeyLayout.Digits -> if (secret) KeyboardType.NumberPassword else KeyboardType.Number
            KeyLayout.Number -> if (secret) KeyboardType.NumberPassword else KeyboardType.Decimal
            KeyLayout.Email -> if (secret) KeyboardType.Password else KeyboardType.Email
            KeyLayout.Url -> if (secret) KeyboardType.Password else KeyboardType.Uri
            KeyLayout.Hex -> if (secret) KeyboardType.Password else KeyboardType.Ascii
            KeyLayout.Text -> if (secret) KeyboardType.Password else KeyboardType.Text
        }
    }
}

// --- Letters ----------------------------------------------------------------------------------------------------------

/**
 * What the fields for text share. With a dial each letter is a part, and so is the free place after the last one: turning
 * goes through a wheel of letters. The last one and the free place can have nothing in them, which is how text gets longer
 * and shorter. A press on the free place while it is held and nothing is in it says that the text is done.
 */
@Stable
public abstract class LetterFieldState<O : ArxFieldOptions> internal constructor(initial: O, begins: String?) :
    TypingState<O, String>(initial, begins) {
    private val letters: LetterParts get() = how as LetterParts

    /** The text. Empty as well while nobody knows it: [known]. */
    public open val value: String get() = text

    override val hasBlank: Boolean get() = true
    override val isBlank: Boolean get() = current.isEmpty()

    /** Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call back. */
    public open fun setValue(text: String): Boolean = put(letters.normal(text))

    /** Empties it from code, also if it is required. Doesn't call back. */
    override fun clear() {
        if (text.isNotEmpty() || !known) replace("")
    }

    /** Opens the keyboard, with the caret before the letter of this number. -1 is at the end. */
    public fun type(caret: Int = -1): Unit = open(if (caret < 0) Letters.count(text) else caret)

    internal abstract fun lettersOf(options: O, needed: Boolean): LetterParts

    override fun partsOf(options: O, needed: Boolean): Parts<String> = lettersOf(options, needed)

    // It is done, and the text is valid: calls back
    internal open fun finished() = Unit

    // There is somebody to call for that
    internal open val finishes: Boolean get() = false

    // --- What is typed

    // Others get neither the text nor the keys
    internal open val secret: Boolean get() = false

    // It shows letters, not dots
    internal open var reveals: Boolean
        get() = true
        set(_) = Unit

    override val draft: String get() = text

    override fun cleaned(text: String): String =
        letters.read(text) ?: letters.read(text.filterNot(Char::isISOControl)).orEmpty()

    override fun edit(text: String) {
        val to = letters.read(text) ?: return
        if (to == current && known) return
        replaceByPerson(to)
        told()
    }

    // It goes in where the caret is, and all of what that makes has to be a value. What the app itself wants of it is for when
    // it is done.
    override fun pasted(before: String, at: Int, more: String): String? {
        val all = more.trim(::isSpace)
        if (all.isEmpty()) return before
        val to = letters.inserted(before, Letters.count(before.substring(0, at)), all)
        val why = letters.whyNot(to) ?: return to
        refuse(because(why))
        return null
    }

    // A word that was completed keeps the space after it
    override fun given(before: String, at: Int, more: String): String? =
        letters.inserted(before, Letters.count(before.substring(0, at)), more).takeIf { letters.whyNot(it) == null } ?: pasted(before, at, more)

    override fun hasRoomFor(text: String): Boolean = Letters.count(text) <= letters.most

    override fun typed(letter: String): Boolean = key(letter)

    override fun erase(): Boolean = key(ArxKeyboardState.DELETE)

    // A letter was typed since the dial came. It goes on with each of them, and nothing is held
    private var wrote by mutableStateOf(false)
    override val writing: Boolean get() = wrote

    override fun finishWriting() {
        wrote = false
        finishIfFine()
    }

    // By what is there once the app had its say about the last letter
    private fun finishIfFine() {
        if (finishes) onceAnswered { if (isValid) finished() }
    }

    // Wherever the caret is, and whether or not a letter is held
    override fun enterKey(): Boolean {
        if (!finishes || letterOn < 0) return super.enterKey()
        wrote = false
        if (!isValid) return true
        finishIfFine()
        if (holding) stage?.letGo()
        return true
    }

    override fun stopReached(stop: Int) {
        super.stopReached(stop)
        wrote = false
    }

    override fun taken() {
        super.taken()
        wrote = false
    }

    override fun left() {
        super.left()
        wrote = false
    }

    // From a real keyboard: the letter goes in where the dial is
    private fun key(key: String): Boolean {
        if (!takesLetters) return false
        forgive()
        val caret = into.takeKey(key, if (onNone) Letters.count(text) else dialed)
        // Not held: a press then does what it does wherever the dial is
        stage?.focus(this, caret.coerceIn(0, max(0, how.count(text) - 1)))
        wrote = true
        return true
    }

    // The dial is where a letter that is typed goes in: on one, or on the place for none, and then it goes to the end
    internal open val takesLetters: Boolean get() = letterOn >= 0 || showsNone

    override fun paste(text: String): Boolean {
        val caret = if (letterOn >= 0) dialed.coerceAtMost(Letters.count(value)) else Letters.count(value)
        if (!usable || text.all(::isSpace)) return false
        val to = pasted(value, value.offsetByCodePoints(0, caret), text) ?: return false
        val count = Letters.count(to) - Letters.count(value)
        edit(to)
        if (stage?.focused === this) stage?.focus(this, (caret + count).coerceIn(0, max(0, how.count(this.text) - 1)), held)
        return true
    }

    private fun takeAll(text: String) = super.take(letters.normal(text))

    // Somebody gave all of it, so it is done
    override fun take(text: String): Boolean = takeAll(text).also { if (it) ifItStays(::finished) }

    override fun takeWhole(text: String): Boolean = take(text)

    override val into: Typing = object : Typing {
        override val typed: String get() = shown
        override val typedNote: String get() = whyNot()?.words ?: note
        override val typedFine: Boolean get() = isValid
        override val secret: Boolean get() = this@LetterFieldState.secret
        override val hides: Boolean get() = this@LetterFieldState.hidesLetters
        override var reveals: Boolean
            get() = this@LetterFieldState.reveals
            set(value) {
                this@LetterFieldState.reveals = value
            }

        override fun takeKey(key: String, caret: Int): Int {
            val before = text
            if (key == ArxKeyboardState.DELETE) {
                if (caret == 0) return caret
                edit(Letters.remove(before, caret - 1))
                return caret - 1
            }
            if (Letters.count(before) >= letters.most) return caret
            edit(Letters.insert(before, caret, key))
            return if (text != before) caret + 1 else caret
        }

        override fun takeTyped(text: String): Boolean = takeAll(text)

        override fun takeDone(): Unit = onceAnswered(::finished)
    }

    override fun nextPart(): Boolean {
        if (dialed >= Letters.count(text)) finishIfFine()
        return false
    }

    // --- How it looks

    override val scrolls: Boolean get() = true
    override val upIsMore: Boolean get() = false

    // Dots in place of the letters
    private val hides: Boolean get() = hidesLetters && !reveals

    // It has dots until somebody wants to see it
    internal open val hidesLetters: Boolean get() = secret

    internal val shown: String get() = if (hides) DOT.repeat(Letters.count(text)) else text

    // While there is nothing in it, and the dial isn't on it
    internal open val blank: String get() = "_"

    // The letter that the dial is on, or -1
    internal open val letterOn: Int get() = if (focusedStop < 0 || showsNone) -1 else dialed

    private val inView: Int get() = (wide / max(2f, theme.px(6))).toInt() + 8

    override fun pieces(open: Boolean): List<Piece> {
        val on = letterOn
        val count = Letters.count(text)
        // Only text
        if (on < 0) return listOf(Piece(shown.ifEmpty { blank }, 0, how.count(text), faint = text.isEmpty()))
        // The dial needs room around the letter that it is on
        return (max(0, on - inView) until minOf(how.count(text), on + inView)).map { i ->
            val free = i >= count
            // What is held has to be seen to be chosen
            val letter = if (free) "_" else if (!hides || i == on && held) Letters.at(text, i) else DOT
            Piece(letter, i, faint = free, pad = if (i == on) 13 else 1)
        }
    }

    override fun stopBox(stop: Int): Box = if (letterOn >= 0 && abs(stop - letterOn) > inView) Box.None else super.stopBox(stop)

    override fun tapped(x: Float, y: Float) {
        if (!usable || held || theme.metrics.input == Input.DialOnly) return super.tapped(x, y)
        if (tappedNone(x, y)) return
        if (y < head) {
            stage?.tappedBeside()
            return
        }
        val count = Letters.count(text)
        val middles = if (letterOn >= 0) {
            (0 until count).map { i -> stopBox(i).let { if (it.w > 0) it.cx else Float.NEGATIVE_INFINITY } }
        } else {
            val box = super.stopBox(0)
            val left = max(box.x, box.cx - theme.body.width(shown) / 2)
            val ends = (0..count).map { left + theme.body.width(Letters.first(shown, it)) }
            ends.zipWithNext { a, b -> (a + b) / 2 }
        }
        type(middles.count { it <= x })
    }

    // It is read as text, and a press types into it
    override fun voice(): Voice = Voice(
        called,
        state = joined(toldValue, wrong?.words.orEmpty()),
        enabled = enabled,
        live = refused != null,
        press = { type() },
        write = ::take,
        hint = if (isEmpty) prompt else "",
    )

    override fun partLabel(part: Int): String =
        if (part >= Letters.count(text)) word(Word.PartFree) else word(Word.PartLetter, "${part + 1}")

    internal companion object {
        const val DOT = "\u2022"
    }
}

private fun contentOf(kind: KeyLayout): ContentType? = if (kind == KeyLayout.Email) ContentType.EmailAddress else null

// With what an app says about a text, after what the kit does
private fun FieldState<*, *>.judged(text: String, why: Reason?, validate: ((String) -> Verdict)?): Reason? {
    if (why != null || validate == null || text.isEmpty() && allowEmpty == true) return why
    val verdict = validate(text)
    return if (verdict.valid) null else because(verdict.id.ifEmpty { "not_valid" }, verdict.why)
}

/** What an app can do with an [ArxTextField] after it was made. */
@Stable
public class ArxTextFieldState(value: String? = "") : LetterFieldState<ArxTextFieldOptions>(ArxTextFieldOptions(), value) {
    override val name: String get() = "text_field"
    override val what: Word get() = Word.Text
    override val plainId: String get() = "text"
    override val layout: KeyLayout get() = options.kind
    override val content: ContentType? get() = contentOf(options.kind)

    override fun lettersOf(options: ArxTextFieldOptions, needed: Boolean): LetterParts =
        LetterParts(options.maxLength, options.kind.wheel, needed)

    override fun valueOf(options: ArxTextFieldOptions): String? = options.value

    override fun allowOf(options: ArxTextFieldOptions): Boolean? = options.allowEmpty

    override fun whyNot(): Reason? = if (known) whyNot(value) else super.whyNot()

    override fun whyNot(text: String): Reason? = judged(text, super.whyNot(text), options.validate)

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val finishes: Boolean get() = true

    override fun finished() {
        options.onDone?.takeUnless { isGone }?.invoke(value)
    }

    override val prompt: String get() = options.placeholder
    override val blank: String get() = prompt.ifEmpty { super.blank }
    override val hasNote: Boolean get() = true
}

/**
 * What an app can do with an [ArxSecretField] after it was made. Others only hear whether there is something in it. It isn't
 * kept when the activity is made again, and the kit writes it down nowhere.
 */
@Stable
public class ArxSecretFieldState(value: String? = "") : LetterFieldState<ArxSecretFieldOptions>(ArxSecretFieldOptions(), value) {
    private var open by mutableStateOf(false)

    /** Whether the text is shown. */
    public val shows: Boolean get() = open

    /** Shows or hides it. */
    public fun show(shows: Boolean) {
        open = shows
    }

    override val name: String get() = "secret_field"
    override val what: Word get() = Word.Password
    override val plainId: String get() = "password"
    override val layout: KeyLayout get() = options.kind
    override val content: ContentType get() = ContentType.Password
    override val secret: Boolean get() = true
    override val hushes: Boolean get() = true

    // Where the dial is among its letters says how many there are
    override val tellsStop: Boolean get() = false
    override var reveals: Boolean
        get() = open
        set(value) {
            open = value
        }

    override fun lettersOf(options: ArxSecretFieldOptions, needed: Boolean): LetterParts =
        LetterParts(options.maxLength, options.kind.wheel, needed)

    override fun valueOf(options: ArxSecretFieldOptions): String? = options.value

    override fun allowOf(options: ArxSecretFieldOptions): Boolean? = options.allowEmpty

    override fun save(): Any? = null

    // --- What was shown to one person isn't for the next: it hides again with another value from elsewhere, and when that person is done

    private var byHand = false

    private inline fun byHand(change: () -> Unit) {
        byHand = true
        change()
        byHand = false
    }

    override fun edit(text: String): Unit = byHand { super.edit(text) }

    override fun turned(steps: Int): Unit = byHand { super.turned(steps) }

    override fun replace(to: Held<String>) {
        if (!byHand) open = false
        byHand = false // What the app says to that is its own
        super.replace(to)
    }

    override fun typingEnded() {
        open = false
    }

    override fun left() {
        super.left()
        open = false
    }

    override fun reachChanged() {
        super.reachChanged()
        if (!inReach) open = false
    }

    // What it is elsewhere is as secret as what is here
    override val nowWords: String get() = because("changed_elsewhere_unsaid").words

    override fun whyNot(): Reason? = if (known) whyNot(value) else super.whyNot()

    override fun whyNot(text: String): Reason? = judged(text, super.whyNot(text), options.validate)

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val finishes: Boolean get() = true

    override fun finished() {
        options.onDone?.takeUnless { isGone }?.invoke(value)
    }

    override val prompt: String get() = options.placeholder
    override val blank: String get() = prompt.ifEmpty { super.blank }
    override val hasNote: Boolean get() = true

    // The eye is one more place, after the free one. There is nothing to look at while nobody knows whether there is one
    private val eyeStop: Int get() = if (known) super.partCount else -1
    override val partCount: Int get() = super.partCount + 1
    override val besideValue: Int get() = 1
    override val holds: Boolean get() = super.holds && stage?.let { it.focused !== this || it.focusedStop != eyeStop } ?: true
    override val letterOn: Int get() = if (focusedStop == eyeStop) -1 else super.letterOn

    override fun holdsAt(stop: Int): Boolean = stop != eyeStop && super.holdsAt(stop)

    override fun stopBox(stop: Int): Box = if (stop == eyeStop) beyondBox else super.stopBox(stop)

    override fun activate(stop: Int): Unit = if (stop == eyeStop) show(!open) else super.activate(stop)

    override val beyond: Float get() = if (theme.tiny) 13f else theme.px(48)

    override fun paintBeyond(pen: Pen, box: Box, ground: Color) {
        if (known) pen.eye(box, open, theme.on(ground).muted)
    }

    override fun tapped(x: Float, y: Float) {
        if (usable && known && beyondBox.contains(x, y)) {
            stage?.go(this, eyeStop, false) { activate(eyeStop) }
        } else {
            super.tapped(x, y)
        }
    }

    // Neither the text nor how long it is
    override val whole: String get() = if (value.isEmpty()) "" else word(Word.Set)

    override fun describe(): List<Affordance> = super.describe().map { it.copy(now = "") }

    override fun performAll(operation: Operation): Outcome =
        if (operation == Operation.Invoke()) super.performAll(operation) else Outcome.Unsupported

    override fun voices(): List<Voice> =
        (if (known) listOf(Voice(word(if (open) Word.Hide else Word.Show), Part.Button, enabled = enabled, press = { activate(eyeStop) }, box = { beyondBox })) else emptyList()) + super.voices()
}

/**
 * What an app can do with an [ArxUnseenField] after it was made. The text that there is never comes here: the app only says whether there is one, and what is typed takes its place as a whole. Others hear whether there is one, and neither
 * the mark nor what is typed. Nothing of it is kept when the activity is made again.
 */
@Stable
public class ArxUnseenFieldState(value: String = "") : LetterFieldState<ArxUnseenFieldOptions>(ArxUnseenFieldOptions(), value) {
    private var there by mutableStateOf<Boolean?>(false)

    // The app's mark for the one that there is now, that when somebody began to type, and the one that goes back to the app
    private var mark = ""
    private var began = ""
    private var from = ""

    // Something is typed here. And the app was told of it: the next mark that it says is one that they have seen
    private var isBegun = false
    private var isTold = false
    private var isAnother by mutableStateOf(false)

    override val name: String get() = "unseen_field"
    override val what: Word get() = Word.Text
    override val plainId: String get() = "text"
    override val layout: KeyLayout get() = options.kind
    override val secret: Boolean get() = true
    override val hidesLetters: Boolean get() = false
    override val hushes: Boolean get() = true

    // Where the dial is among the letters says how many were typed
    override val tellsStop: Boolean get() = false

    /** What was typed here. Never the one that there is, which nobody has here. */
    override val value: String get() = current

    override val text: String get() = current

    /** What was typed here, from code. False, and nothing changed, if it won't do. Doesn't call back. */
    override fun setValue(text: String): Boolean = if (text.isEmpty()) true.also { if (value.isNotEmpty()) replace("") } else super.setValue(text)

    /** Whether there is one, where it is kept. Null: nobody knows. Setting it leaves what was typed here, and doesn't call back. */
    public var entered: Boolean?
        get() = there
        set(value) {
            if (value == there) return
            there = value
            changed()
        }

    /** Another one than before: the one that there is was set anew. Doesn't call back. */
    public fun setMark(mark: String) {
        if (mark == this.mark) return
        this.mark = mark
        if (isTold) { // What it was refused for: they know of that one by now
            from = mark
            isTold = false
        }
        sayAnother()
    }

    /** There is another one by now than when somebody began with what is typed here. The words for it are below the box. */
    public fun another(): Boolean = isAnother

    /** The app has what was typed, and this is its mark: nothing is typed here any more, and there is one. Doesn't call back. */
    public fun wasTaken(mark: String = "") {
        there = true
        super.replace(Held(""))
        this.mark = mark
        begunOrNot()
        changed()
    }

    /** There is none, and nothing is typed here. Doesn't call back. */
    override fun clear() {
        if (allowEmpty == false && !required) return
        there = false
        replace("")
    }

    override val known: Boolean get() = there != null || current.isNotEmpty()
    override val isEmpty: Boolean get() = known && current.isEmpty() && there == false

    override fun setUnknown() {
        there = null
        replace("")
    }

    override fun lettersOf(options: ArxUnseenFieldOptions, needed: Boolean): LetterParts = LetterParts(options.maxLength, options.kind.wheel, needed)

    override fun valueOf(options: ArxUnseenFieldOptions): String = options.value

    override fun allowOf(options: ArxUnseenFieldOptions): Boolean? = options.allowEmpty

    override fun accept(last: ArxUnseenFieldOptions?, now: ArxUnseenFieldOptions) {
        super.accept(last, now)
        if (last?.entered != now.entered || last == null) entered = now.entered
        if (last?.mark != now.mark) setMark(now.mark)
        begunOrNot()
        if (last?.now != now.now) sayAnother(true)
    }

    // An app that says all of it with each composition says this, too
    override fun assign(now: ArxUnseenFieldOptions, first: Boolean) {
        if (saysAll) entered = now.entered
        super.assign(now, first)
    }

    override fun save(): Any? = null

    override fun replace(to: Held<String>) {
        super.replace(to)
        begunOrNot()
    }

    private fun begunOrNot() {
        val typed = current.isNotEmpty()
        if (typed && !isBegun) {
            began = mark
            from = mark
            isTold = false
        }
        isBegun = typed
        sayAnother()
    }

    // It is said below the box until what is typed here is gone, or has taken its place. Any text does: nowWords has the words
    private fun sayAnother(anew: Boolean = false) {
        val another = isBegun && began != mark
        if (another == isAnother && !anew) return
        isAnother = another
        say(unsent, if (another) ANOTHER else options.now)
    }

    override val nowWords: String get() = because("another_by_now").words
    override val nowGoesBelow: Boolean get() = true

    override fun whyNot(): Reason? = when {
        !known -> super.whyNot()
        current.isNotEmpty() -> whyNot(current)
        there == true -> null // What there is stays
        else -> whyNone()
    }

    override fun whyNot(text: String): Reason? = if (text.isEmpty()) whyNone() else judged(text, super.whyNot(text), options.validate)

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val finishes: Boolean get() = true

    // With nothing typed nothing is given, and what there is stays
    override fun finished() {
        if (current.isNotEmpty()) give(current)
    }

    private fun give(text: String) {
        val from = if (isBegun) from else mark
        this.from = mark // The same press again means the one that is said to be there by now
        isTold = true
        entered = text.isNotEmpty()
        options.onDone?.takeUnless { isGone }?.invoke(text, from, text.isNotEmpty())
    }

    // Somebody says that there is to be none. What was typed is gone as well
    override fun take(text: String): Boolean {
        if (text.isNotEmpty()) return super.take(text)
        if (!mayBeEmpty) return false
        val from = if (isBegun) from else mark
        val typed = current.isNotEmpty()
        there = false
        if (typed) replaceByPerson("") else changed()
        if (typed) told()
        onceAnswered { if (isEmpty) options.onDone?.takeUnless { isGone }?.invoke("", from, false) }
        return true
    }

    // Of what could be there instead of the one that is nothing is said
    override val prompt: String get() = if (there == false) options.placeholder else ""
    override val blank: String get() = if (there == true) word(Word.Entered) else prompt.ifEmpty { super.blank }

    // The word stays while the dial is on it. Only what is held begins a new text
    override val letterOn: Int get() = if (current.isEmpty() && !held) -1 else super.letterOn
    override val takesLetters: Boolean get() = focusedStop >= 0

    // It isn't empty, so the word for that is as clear as a value
    override fun pieces(open: Boolean): List<Piece> = super.pieces(open).let { all -> if (current.isEmpty() && there == true && letterOn < 0) all.map { it.copy(faint = false) } else all }

    override val hasNote: Boolean get() = options.validate != null
    override val across: String get() = refused?.words ?: whyNot()?.words ?: noneAcross.orEmpty()

    // Where a secret has its eye. There is nothing here to look at, and nothing to press
    override val beyond: Float get() = if (theme.tiny) 13f else theme.px(48)

    override fun paintBeyond(pen: Pen, box: Box, ground: Color) {
        if (current.isEmpty() && there == true) pen.icon(Icons.lock, box.cx, box.cy, if (theme.tiny) 9f else theme.icon(Size.Small), theme.on(ground).muted)
    }

    override val toldValue: String get() = word(if (there == null) Word.NotKnown else if (there == true) Word.Entered else Word.NotSet)

    override fun describe(): List<Affordance> = super.describe().map { it.copy(now = "") }

    override fun performAll(operation: Operation): Outcome = if (operation == Operation.Invoke()) super.performAll(operation) else Outcome.Unsupported

    private companion object {
        const val ANOTHER = "another"
    }
}

/** What an app can do with an [ArxSearchField] after it was made. */
@Stable
public class ArxSearchFieldState(value: String? = "") : LetterFieldState<ArxSearchFieldOptions>(ArxSearchFieldOptions(), value) {
    override val name: String get() = "search_field"
    override val what: Word get() = Word.Search
    override val plainId: String get() = "search"
    override val layout: KeyLayout get() = KeyLayout.Text

    override fun lettersOf(options: ArxSearchFieldOptions, needed: Boolean): LetterParts =
        LetterParts(options.maxLength, required = needed)

    override fun valueOf(options: ArxSearchFieldOptions): String? = options.value

    override fun allowOf(options: ArxSearchFieldOptions): Boolean? = options.allowEmpty

    override fun accept(last: ArxSearchFieldOptions?, now: ArxSearchFieldOptions) {
        super.accept(last, now)
        if (last != null && last.list !== now.list) {
            last.list?.showOnly(null)
            sought = null
        }
    }

    // What the list was told last
    private var sought: String? = null

    // The list follows the text, whoever changed that
    override fun follow() {
        val list = options.list ?: return
        val wanted = value
        if (wanted == sought) return
        sought = wanted
        list.showOnly(if (wanted.isEmpty()) null else { one -> Letters.found("${one.label} ${one.detail}", wanted) })
    }

    override fun assign(now: ArxSearchFieldOptions, first: Boolean) {
        super.assign(now, first)
        follow()
    }

    override fun changed() {
        follow()
        super.changed()
    }

    override fun removed() {
        super.removed()
        if (!sought.isNullOrEmpty()) options.list?.showOnly(null)
        sought = null
    }

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val finishes: Boolean get() = true

    override fun finished() {
        options.onDone?.takeUnless { isGone }?.invoke(value)
    }

    private val shownPrompt: String get() = options.placeholder ?: word(Word.Search)

    // Not a second time what it is called
    override val prompt: String get() = shownPrompt.takeIf { it != called }.orEmpty()
    override val blank: String get() = shownPrompt.ifEmpty { super.blank }
    override val note: String get() = if (value.isEmpty()) "" else options.list?.let { word(Word.Found, "${it.count}") }.orEmpty()
    override val hasNote: Boolean get() = options.list != null
    override val aside: Float get() = if (theme.tiny) 11f else theme.px(44)

    override fun paintAside(pen: Pen, box: Box, ground: Color): Unit =
        pen.icon(Icons.search, box.cx, box.cy, if (theme.tiny) 9f else theme.icon(Size.Small), theme.on(ground).muted)
}

// --- Codes and bytes --------------------------------------------------------------------------------------------------

/** What an app can do with an [ArxCodeField] after it was made. */
@Stable
public class ArxCodeFieldState(value: String? = "") : TypingState<ArxCodeFieldOptions, String>(ArxCodeFieldOptions(), value) {
    private val code: CodeParts get() = how as CodeParts

    // Why it wasn't right, until something is entered
    private var notRight by mutableStateOf<Reason?>(null)

    override val takesRepeats: Boolean get() = false
    override val name: String get() = "code_field"
    override val what: Word get() = Word.Code
    override val plainId: String get() = "code"
    override val hasBlank: Boolean get() = true
    override val isBlank: Boolean get() = current.isBlank()

    /** The code, or empty until all boxes are full. [isEmpty] says whether there is nothing in any of them. */
    public val value: String get() = text

    /** What is in the boxes: a hyphen for an empty one that others come after, and nothing for those at the end. */
    public val entered: String get() = code.kept(current)

    /** Whether all boxes are full. */
    public val isFull: Boolean get() = code.isFull(current)

    /** Sets a whole code from code, or empties it. False, and nothing changed, if it isn't one. Doesn't call back. */
    public fun setValue(text: String): Boolean {
        if (text.isEmpty()) {
            clear()
            return true
        }
        return put(text).also { if (it) notRight = null }
    }

    /** Empties it from code. Doesn't call back. */
    override fun clear() {
        notRight = null
        forgive()
        if (current != how.start || !known) replace(how.start)
    }

    /**
     * Starts over, and says so until something is entered. Without words it has those of the reason `not_right`. Doesn't call
     * back: an app that has the value sets it to nothing.
     */
    public fun wrong(why: String = "") {
        clear()
        notRight = because("not_right", why)
        changed()
    }

    override fun partsOf(options: ArxCodeFieldOptions, needed: Boolean): Parts<String> =
        CodeParts(options.digits, options.letters, needed)

    override fun valueOf(options: ArxCodeFieldOptions): String? = options.value

    override fun allowOf(options: ArxCodeFieldOptions): Boolean? = options.allowEmpty

    // What the app said last. The same again changes nothing, also not that it wasn't right.
    private var given: String? = null

    override fun assign(now: ArxCodeFieldOptions, first: Boolean) {
        val before = state
        super.assign(now, first)
        if (now.value != given && state != before) notRight = null
        given = now.value
    }

    override fun whyNot(): Reason? = notRight?.takeIf { known } ?: super.whyNot()

    override fun told() {
        notRight = null
        options.onChange?.takeUnless { isGone }?.invoke(entered, isValid)
    }

    // Done every time all of it is given, also if it is the same
    override fun take(text: String): Boolean {
        if (text.isEmpty()) return takeNothing()
        val before = state
        if (!setValue(text)) return false
        forgive()
        val to = state
        if (state != before) told()
        onceAnswered { if (state == to) done() }
        return true
    }

    // None, and only where that was said to be a value
    private fun takeNothing(): Boolean {
        if (allowEmpty != true || !mayBeEmpty) return false
        val other = !isEmpty
        clear()
        if (other) told()
        onceAnswered { if (isEmpty) done() }
        return true
    }

    override fun ended() {
        if (isFull) done()
    }

    // By what is there once the app had its say about the last box
    private fun doneIfFull(): Unit = onceAnswered(::ended)

    private fun done() {
        options.onDone?.takeUnless { isGone }?.invoke(value)
    }

    override fun nextPart(): Boolean = super.nextPart().also { if (!it) doneIfFull() }

    override val whole: String get() = if (current.isBlank()) "" else current.replace(' ', '-')

    override fun partLabel(part: Int): String = word(Word.PartBox, "${part + 1}")

    // --- Typing

    override val layout: KeyLayout get() = if (options.letters) KeyLayout.Text else KeyLayout.Digits
    override val behindParts: Boolean get() = true
    override val takesRaw: Boolean get() = true
    override val content: ContentType get() = ContentType.SmsOtpCode

    // The system types from the first box on. What is typed is all that is there.
    override val draft: String get() = current.trimEnd()

    override fun cleaned(text: String): String = code.normal(text).filter { it in code.wheel }.take(code.digits)

    // Whatever is there, what is pasted is all of it
    override fun pasted(before: String, at: Int, more: String): String? = wholeOf(more, before, code::normal)

    override fun given(before: String, at: Int, more: String): String? = filledIn(more, before, at, code::normal)

    override fun edit(text: String) {
        val to = cleaned(text).padEnd(code.digits)
        if (to == current && known) return
        replace(to)
        told()
        if (isFull) {
            stopTyping()
            onceAnswered { if (current == to) done() }
        }
    }

    override fun beginTyping() {
        // Its text field has no holes
        if (stage?.systemKeyboard == true && ' ' in current.trimEnd()) replace(current.substringBefore(' ').padEnd(code.digits))
    }

    override val into: Typing = object : Typing {
        override val typed: String get() = current.replace(' ', '_')
        override val typedNote: String get() = (refused ?: notRight)?.words.orEmpty()
        override val typedFine: Boolean get() = isFull

        override fun takeKey(key: String, caret: Int): Int {
            val at = if (key == ArxKeyboardState.DELETE) caret - 1 else caret
            val letter = if (key == ArxKeyboardState.DELETE) " " else code.normal(key)
            if (at !in 0 until code.digits || letter.length != 1 || letter != " " && letter !in code.wheel) return caret
            val to = current.replaceRange(at, at + 1, letter)
            notRight = null
            if (to != current || !known) {
                replace(to)
                told()
            }
            return if (letter == " ") at else at + 1
        }

        override fun endsAt(caret: Int): Boolean = isFull && caret == code.digits

        override fun takeTyped(text: String): Boolean {
            val before = state
            return setValue(text).also { if (state != before) told() }
        }

        override fun takeDone(): Unit = doneIfFull()
    }

    override fun tapped(x: Float, y: Float) {
        if (!usable || held || theme.metrics.input == Input.DialOnly) return super.tapped(x, y)
        if (tappedNone(x, y)) return
        val on = (0 until stops).firstOrNull { stopBox(it).contains(x, y) }
        if (on == null) {
            stage?.tappedBeside()
            return
        }
        // At the first empty one, unless one that is full was meant
        open(if (current[on] == ' ') current.indexOf(' ') else on)
    }

    override fun voice(): Voice = super.voice().copy(press = { open(max(0, current.indexOf(' '))) })

    // --- How it looks

    override fun pieces(open: Boolean): List<Piece> = current.mapIndexed { i, one ->
        Piece(if (one == ' ') "" else "$one", i, digits = 1, hex = options.letters, pad = if (partCount <= 6) 15 else 8)
    }

    override val hasNote: Boolean get() = true
    override val boxed: Boolean get() = true
    override val breaks: Boolean get() = partCount > 8

    override fun rowOf(part: Int, rows: Int): Int = part * rows / partCount
}

/** What an app can do with an [ArxHexField] after it was made. */
@Stable
public class ArxHexFieldState(value: String? = "") : TypingState<ArxHexFieldOptions, List<Int>>(ArxHexFieldOptions(), value) {
    // Digits, while a keyboard is open. They count once it is done.
    private var digits by mutableStateOf("")

    override val name: String get() = "hex_field"
    override val what: Word get() = Word.Bytes
    override val plainId: String get() = "bytes"
    private val all: Int get() = 2 * (how as ByteParts).bytes

    /** The bytes as text. Empty if there is none, or while nobody knows it: [known]. */
    public val value: String get() = text

    /** The bytes as numbers. */
    public val bytes: List<Int> get() = current

    /** Sets it from code. False, and nothing changed, if it isn't valid. Doesn't call back. */
    public fun setValue(text: String): Boolean = put(text)

    override fun partsOf(options: ArxHexFieldOptions, needed: Boolean): Parts<List<Int>> =
        ByteParts(options.bytes, options.separator, options.group, options.byDigit)

    override fun valueOf(options: ArxHexFieldOptions): String? = options.value

    override fun allowOf(options: ArxHexFieldOptions): Boolean = options.allowEmpty

    override fun told() {
        options.onChange?.takeUnless { isGone }?.invoke(value)
    }

    override val ends: Boolean get() = true

    override fun tellDone(): Boolean = options.onDone?.takeUnless { isGone }?.invoke(value) != null

    override fun partLabel(part: Int): String = word(Word.PartByte, "${part + 1}")

    override fun amountOf(part: Int): Amount = current[part].let { Amount(it, 0, 255, Octets.text(listOf(it))) }

    // --- Typing

    override val layout: KeyLayout get() = KeyLayout.Hex
    override val takesRaw: Boolean get() = true
    override val draft: String get() = digits

    override fun beginTyping() {
        digits = if (hasValue) Octets.text(current) else ""
    }

    override fun cleaned(text: String): String = Letters.lower(text).filter(Octets::isDigit).take(all)

    override fun pasted(before: String, at: Int, more: String): String? = wholeOf(more, before, ::digitsOf)

    override fun given(before: String, at: Int, more: String): String? = filledIn(more, before, at, ::digitsOf)

    private fun digitsOf(text: String) = Octets.text(how.read(text).orEmpty())

    override fun edit(text: String) {
        forgive()
        digits = cleaned(text)
    }

    override val into: Typing = object : Typing {
        override val typed: String get() = digits
        override val typedNote: String get() = word(Word.DigitsOf, "${digits.length}", "$all")
        override val typedFine: Boolean get() = digits.length == all

        // While all digits are there, one that is typed takes the place of the next
        override fun takeKey(key: String, caret: Int): Int {
            if (key == ArxKeyboardState.DELETE) {
                if (caret == 0) return 0
                digits = digits.removeRange(caret - 1, caret)
                return caret - 1
            }
            if (key.length != 1 || !Octets.isDigit(key[0]) || caret >= all) return caret
            digits = digits.replaceRange(caret, if (digits.length == all) caret + 1 else caret, Letters.lower(key))
            return caret + 1
        }

        override fun takeTyped(text: String): Boolean {
            digits = Octets.text(Octets.parse(text, all / 2) ?: return false)
            return true
        }

        override fun takeDone() {
            takeWhole(digits)
        }
    }

    override fun tapped(x: Float, y: Float) {
        if (!usable || held || theme.metrics.input == Input.DialOnly) return super.tapped(x, y)
        if (tappedNone(x, y)) return
        val on = (0 until stops).firstOrNull { stopBox(it).contains(x, y) }
        if (on == null) stage?.tappedBeside() else open(if (hasValue) 2 * on else 0, on)
    }

    override fun voice(): Voice = super.voice().copy(press = { open(0) })

    // --- How it looks

    // Close to each other, the mark of the dial gets room from the others
    private val close: Boolean get() = options.separator.isEmpty() || options.group > 1

    override fun pieces(open: Boolean): List<Piece> {
        val on = if (focusedStop >= 0 && close && current.size > 1) dialed else -1
        val group = max(1, options.group)
        return current.flatMapIndexed { i, byte ->
            val pad = if (!close) 4 else if (on < 0) 5 else if (i == on) 13 else 3
            val number = Piece(if (hasValue) Octets.text(listOf(byte)) else "--", i, digits = 2, hex = true, pad = pad)
            if (i > 0 && options.separator.isNotEmpty() && i % group == 0) listOf(Piece(options.separator, i, 0), number) else listOf(number)
        }
    }

    // The same number in each row, in whole groups if they are marked
    override fun rowOf(part: Int, rows: Int): Int {
        val whole = if (options.separator.isNotEmpty() && options.group > 1) options.group else if (current.size >= 8) 4 else 1
        val each = ((current.size + rows - 1) / rows + whole - 1) / whole * whole
        return minOf(part / each, rows - 1)
    }

    override val note: String
        get() = when {
            typing && draft.length != all -> into.typedNote
            focusedStop >= 0 && current.size > 1 -> word(Word.ByteOf, "${dialed + 1}", "${current.size}")
            else -> ""
        }
    override val hasNote: Boolean get() = true
    override val breaks: Boolean get() = current.size > 1
}
