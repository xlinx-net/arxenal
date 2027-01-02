package net.arxenal

import android.animation.ValueAnimator
import android.app.UiModeManager
import android.content.ClipboardManager
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.InputDevice
import android.view.ViewConfiguration
import android.view.inputmethod.InputMethodManager
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.Box as Frame
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.absolutePadding
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.ExperimentalComposeUiApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.focusTarget
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.isMetaPressed
import androidx.compose.ui.input.key.isShiftPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.key.utf16CodePoint
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.motionEventSpy
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.rotary.onRotaryScrollEvent
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.node.ModifierNodeElement
import androidx.compose.ui.node.TraversableNode
import androidx.compose.ui.node.requireLayoutCoordinates
import androidx.compose.ui.node.traverseDescendants
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFontFamilyResolver
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalResources
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp

/**
 * A screen for the kit's components, as large as it is allowed to be.
 *
 * Turning a crown, the arrow keys, Return and Back are the dial. Tab goes from one control to the next, and takes hold at
 * once of what has a value, so that the arrow keys change it. For any other dial, call [Stage.turn], [Stage.press] and
 * [Stage.back].
 *
 * @param stage what to use from code: its dial, its registry, and what it shows over the screen.
 * @param page which page this is, if it isn't an [ArxPage]: see [Stage.page].
 * @param skin how everything looks.
 * @param skins several of them in place of [skin], such as the dark and the light form that [Skin.allFrom] gives: the first that is as dark or as light as the system is used, or else the first.
 * @param round the screen is a circle. What the device says if left out.
 * @param input touch, or a dial only.
 * @param dial what is turned here, if the app knows it. It goes before [dialTurnsOnly]. [DialKind.None] is for a phone that nothing is connected to: then no mark shows after a finger, and
 * nothing waits for a dial.
 * @param partOfPage this is a part of a page that the app draws itself, such as one control in it, and no small screen: it has the sizes of the screen that the page is on, however low it is, and only its own width
 * and height. It isn't round.
 * @param dialTurnsOnly the dial can't be pressed: then a tap beside all controls presses what has the focus. True on a
 * watch with a crown or a bezel if left out.
 * @param systemKeyboard there is a keyboard of the system to type with. Otherwise fields for text open that of the kit.
 * What the device has if left out.
 * @param animate whether anything moves. What the person has set for the device if left out.
 * @param fonts the letters.
 * @param insetTop what the system draws over at the top, such as a status bar.
 * @param insetBottom what the system draws over at the bottom. With its keyboard, as in `WindowInsets.safeDrawing`, what somebody types into
 * is scrolled to where it can be seen.
 * @param insetLeft what the system has at the left, such as a cutout in landscape. The colour of the skin goes there, and nothing else.
 * @param insetRight the same at the right.
 * @param takesFocus it asks for the keys and the crown as soon as it is there. Otherwise it gets them once it is touched.
 */
@Composable
public fun ArxStage(
    modifier: Modifier = Modifier,
    stage: Stage = rememberStage(),
    page: Any? = null,
    skin: Skin = Skins.graphite,
    round: Boolean = LocalConfiguration.current.isScreenRound,
    input: Input = Input.TouchAndDial,
    dialTurnsOnly: Boolean = dialOfDeviceTurnsOnly(),
    systemKeyboard: Boolean = hasSystemKeyboard(),
    animate: Boolean = animatorsOn(),
    fonts: Fonts = Fonts(),
    insetTop: Dp = 0.dp,
    insetBottom: Dp = 0.dp,
    insetLeft: Dp = 0.dp,
    insetRight: Dp = 0.dp,
    takesFocus: Boolean = true,
    dial: DialKind? = null,
    partOfPage: Boolean = false,
    skins: List<Skin> = listOf(skin),
    content: @Composable () -> Unit,
) {
    val skin = if (skins.size > 1) skins.fit(isSystemInDarkTheme()) else skins.firstOrNull() ?: skin
    val moreContrast = wantsMoreContrast()
    val scope = rememberCoroutineScope()
    remember(stage, skin) {
        stage.skin = skin
        true
    }
    remember(stage, page) {
        stage.page = page
        true
    }
    remember(stage, dialTurnsOnly) {
        stage.dialTurnsOnly = dialTurnsOnly
        true
    }
    remember(stage, dial) {
        stage.dial = dial
        true
    }
    remember(stage, systemKeyboard) {
        stage.systemKeyboard = systemKeyboard
        true
    }
    val resources = LocalResources.current
    remember(stage, resources) {
        stage.reasonWords = { id -> Reasons.resources[id]?.let(resources::getString) }
        stage.words = { word, with ->
            if (word.one == null) {
                // Without anything to put in it isn't a format
                if (with.isEmpty()) resources.getString(word.resource) else resources.getString(word.resource, *with.toTypedArray())
            } else {
                resources.getQuantityString(word.resource, quantityOf(with[word.counts]), *with.toTypedArray())
            }
        }
        true
    }
    DisposableEffect(stage, scope) {
        stage.scope = scope
        onDispose { stage.scope = null }
    }
    val asker = remember { FocusRequester() }
    if (takesFocus) LaunchedEffect(asker) { asker.requestFocus() }
    SideEffect { stage.takeKeys = { asker.requestFocus() } }
    BackGesture(stage)
    val context = LocalContext.current
    val crown = remember(stage, context) { Crown(stage, ViewConfiguration.get(context).scaledVerticalScrollFactor) }
    val keys = remember(stage, context) {
        Keys(stage) { context.getSystemService(ClipboardManager::class.java)?.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(context)?.toString() }
    }
    val round = round && !partOfPage
    val shape = if (round) Modifier.clip(CircleShape) else Modifier
    @OptIn(ExperimentalComposeUiApi::class) // It hears of every event before anything on the stage does, and takes none
    val forces = Modifier.motionEventSpy(stage.pressures::saw)
    BoxWithConstraints(
        modifier
            .fillMaxSize()
            .then(shape)
            .then(forces)
            .background(stage.skin.colors.background.color)
            .focusRequester(asker)
            .onRotaryScrollEvent { crown.turn(it.verticalScrollPixels) }
            .onKeyEvent(keys::pressed)
            .onFocusChanged { keys.own = it.isFocused }
            // Not focusable(), which would make the whole screen one thing for a screen reader
            .focusTarget()
            .pointerInput(asker) {
                // Of several stages, the keys and the crown go to the one that was touched last
                awaitEachGesture {
                    awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                    stage.touched()
                    // Not from a text field that somebody types into
                    if (stage.typing == null) asker.requestFocus()
                }
            }
            .pointerInput(stage) {
                awaitEachGesture {
                    awaitFirstDown()
                    val up = waitForUpOrCancellation()
                    if (up != null && stage.metrics.input == Input.TouchAndDial) stage.tappedBeside()
                }
            }
            .absolutePadding(left = insetLeft, right = insetRight)
            .then(WalkElement(stage)),
    ) {
        // Without a dial a tiny one is touched as well, as nothing else is left
        val used = if (dial == DialKind.None) Input.TouchAndDial else input
        val metrics = if (partOfPage) {
            val screen = LocalWindowInfo.current.containerSize
            Metrics(maxWidth, maxHeight, false, used, animate, page = with(LocalDensity.current) { DpSize(screen.width.toDp(), screen.height.toDp()) }, moreContrast = moreContrast)
        } else {
            Metrics(maxWidth, maxHeight, round, used, animate, insetTop, insetBottom, insetLeft, insetRight, moreContrast = moreContrast)
        }
        remember(stage, metrics) {
            stage.metrics = metrics
            true
        }
        // The keyboard of the system comes in at the bottom, once somebody types
        val typing = stage.typing
        LaunchedEffect(typing, metrics) {
            if (typing == null) return@LaunchedEffect
            withFrameNanos { } // By the next frame the page is as long as it has to be for that
            stage.pageAround(typing)?.clearOf(typing)
        }
        val letters = letters(fonts, metrics)
        remember(stage, letters) {
            stage.letters = letters
            true
        }
        CompositionLocalProvider(LocalStage provides stage, LocalParent provides null, LocalLayoutDirection provides LayoutDirection.Ltr) {
            // What is covered isn't there for a screen reader either
            val covered = stage.floating.any { it is Overlay<*> }
            Frame(if (covered) Modifier.fillMaxSize().clearAndSetSemantics { } else Modifier.fillMaxSize()) { content() }
            stage.floating.forEach { one -> key(one) { one.Host() } }
        }
    }
}

@Composable
private fun letters(fonts: Fonts, metrics: Metrics): Letters {
    val family = faces(fonts.family, metrics)
    val mono = faces(fonts.mono, metrics)
    return remember(family, mono, fonts) { lettersOf(fonts, family, mono) }
}

// The letters of one font in any size
@Composable
private fun faces(family: FontFamily, metrics: Metrics): (Float) -> Face {
    val measurer = rememberTextMeasurer(cacheSize = CACHED)
    val density = LocalDensity.current
    val typeface by LocalFontFamilyResolver.current.resolve(family)
    return remember(family, metrics.scale, metrics.tiny, measurer, density, typeface) { facesOf(family, metrics, measurer, density, typeface) }
}

// What turns on a watch is its crown or bezel, whichever shape its screen has. The button of a crown belongs to the system. What
// turns elsewhere, such as the knob of a car, can be pressed as far as anybody knows
@Composable
private fun dialOfDeviceTurnsOnly(): Boolean {
    val context = LocalContext.current
    return remember(context) {
        val turns = InputDevice.getDeviceIds().any { InputDevice.getDevice(it)?.supportsSource(InputDevice.SOURCE_ROTARY_ENCODER) == true }
        val watch = context.packageManager.hasSystemFeature(PackageManager.FEATURE_WATCH)
        turnsOnly(turns && watch)
    }
}

// Nobody can ask which of the two a watch has
internal fun turnsOnly(crownOrBezel: Boolean): Boolean = if (crownOrBezel) Sizes.CROWN_OR_BEZEL_TURNS_ONLY else Sizes.DIAL_TURNS_ONLY

@Composable
private fun hasSystemKeyboard(): Boolean {
    val context = LocalContext.current
    return remember(context) { context.getSystemService(InputMethodManager::class.java)?.enabledInputMethodList?.isNotEmpty() ?: false }
}

// What a person has set for the whole device. It may change while this is on the screen.
@Composable
private fun animatorsOn(): Boolean {
    val resolver = LocalContext.current.contentResolver
    var on by remember { mutableStateOf(ValueAnimator.areAnimatorsEnabled()) }
    DisposableEffect(resolver) {
        val watch = object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) {
                on = Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) != 0f
            }
        }
        resolver.registerContentObserver(Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE), false, watch)
        onDispose { resolver.unregisterContentObserver(watch) }
    }
    return on
}

// Whether a person asked the system for more contrast, which it can be asked since Android 14. It may change while this is on the screen.
@Composable
private fun wantsMoreContrast(): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) return false
    val context = LocalContext.current
    val system = remember(context) { context.getSystemService(UiModeManager::class.java) } ?: return false
    var contrast by remember(system) { mutableFloatStateOf(system.contrast) }
    DisposableEffect(system) {
        val watch = UiModeManager.ContrastChangeListener { contrast = it }
        system.addContrastChangeListener(context.mainExecutor, watch)
        onDispose { system.removeContrastChangeListener(watch) }
    }
    return asksForMore(contrast)
}

// From -1 to 1, where 0 is the usual. The settings of Android have 0.5 for medium and 1 for high
internal fun asksForMore(contrast: Float): Boolean = contrast >= 0.5f

// The system's gesture for back, where it no longer comes as a key
@Composable
private fun BackGesture(stage: Stage) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU || !stage.canGoBack) return
    val view = LocalView.current
    DisposableEffect(stage, view) {
        val dispatcher = view.findOnBackInvokedDispatcher()
        val callback = OnBackInvokedCallback { stage.back() }
        dispatcher?.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, callback)
        onDispose { dispatcher?.unregisterOnBackInvokedCallback(callback) }
    }
}

// The keys of a D-pad or a keyboard
private class Keys(private val stage: Stage, private val clip: () -> String?) {
    // The stage has the keys itself, and nothing that is on it
    var own = true

    // What was open or held when the key for back went down
    private var before: Any? = null

    private val open: Any?
        get() = if (stage.canGoBack) stage.registry.contexts.last().key to stage.focused.takeIf { stage.held } else null

    fun pressed(event: KeyEvent): Boolean {
        val down = event.type == KeyEventType.KeyDown
        val again = event.nativeKeyEvent.repeatCount > 0
        // What the text field of the system leaves over, such as an arrow at the end of a word, isn't for the dial
        if (stage.typing != null && event.key !in OF_NO_TEXT) return false
        // Nor is what something of the app's own didn't want while that has them: Enter there presses nothing here
        if (stage.typing == null && !own) return false
        return when (event.key) {
            Key.DirectionRight -> down && stage.turn(1)
            Key.DirectionLeft -> down && stage.turn(-1)
            Key.DirectionDown -> down && stage.turn(if (upIsMore) -1 else 1)
            Key.DirectionUp -> down && stage.turn(if (upIsMore) 1 else -1)
            Key.Tab -> down && stage.tab(if (event.isShiftPressed) -1 else 1)
            // In a field that is held, or that somebody writes in, it is a letter
            Key.Spacebar if stage.typesInto?.let { stage.held || it.writing } == true -> {
                if (down) stage.type(" ")
                true
            }
            Key.Enter, Key.NumPadEnter, Key.DirectionCenter, Key.Spacebar -> {
                // One that is held down is one press, which some things go by how long it is
                val at = event.nativeKeyEvent.eventTime
                if (!down) stage.pressUp(at) else if (!again) if (event.key == Key.Enter || event.key == Key.NumPadEnter) stage.enterDown(at) else stage.use(at)
                true
            }
            // The system goes back when the key comes up, so that is when this does. Only from what it went down for.
            Key.Back, Key.Escape -> if (down) {
                if (!again) before = open
                before != null
            } else {
                val meant = before
                before = null
                if (meant != null && meant == open) stage.back()
                meant != null
            }
            Key.Backspace, Key.Delete -> down && stage.erase()
            Key.Paste -> down && pasted()
            // A digit that is held down would enter itself again, and 1111 would be another wrong try
            else -> down && (again && stage.typesInto?.takesRepeats == false || typed(event))
        }
    }

    // What a key types goes to the field that the dial is on. With another key held down it is something else.
    private fun typed(event: KeyEvent): Boolean {
        if (event.key == Key.V && event.isCtrlPressed && !event.isAltPressed) return pasted()
        if (event.isCtrlPressed || event.isMetaPressed || event.utf16CodePoint == 0) return false
        val letter = event.utf16CodePoint
        return Character.isValidCodePoint(letter) && stage.type(String(Character.toChars(letter)))
    }

    private fun pasted(): Boolean {
        if (stage.typesInto == null) return false
        clip()?.let(stage::paste)
        return true
    }

    private val upIsMore: Boolean get() = stage.held && stage.focused?.upIsMore == true

    private companion object {
        val OF_NO_TEXT = setOf(Key.Back, Key.Escape, Key.Tab)
    }
}

// Counts pixels until they make a step. What is left over waits for the next turn, however long that takes.
private class Crown(private val stage: Stage, private val step: Float) {
    private var left = 0f

    fun turn(pixels: Float): Boolean {
        left += pixels / step
        val steps = left.toInt()
        left -= steps
        return steps == 0 || stage.turn(steps)
    }
}

private data class WalkElement(val stage: Stage) : ModifierNodeElement<WalkNode>() {
    override fun create() = WalkNode(stage)

    override fun update(node: WalkNode) = node.change(stage)
}

// Tells the stage what is on it in which order, and where
private class WalkNode(var stage: Stage) : Modifier.Node(), TraversableNode {
    override val traverseKey: Any get() = "$WALK.stage"

    override fun onAttach() {
        stage.walk = ::walk
        stage.locate = ::locate
    }

    override fun onDetach() {
        stage.walk = null
        stage.locate = null
    }

    fun change(to: Stage) {
        onDetach()
        stage = to
        onAttach()
    }

    private fun walk(): List<Component> = buildList {
        if (isAttached) {
            traverseDescendants(WALK) {
                add((it as ComponentNode).one)
                TraversableNode.Companion.TraverseDescendantsAction.ContinueTraversal
            }
        }
    }

    private fun locate(one: Component, at: Offset): Offset? {
        val node = one.node ?: return null
        if (!isAttached || !node.isAttached) return null
        val from: LayoutCoordinates = node.requireLayoutCoordinates()
        val to = requireLayoutCoordinates()
        if (!from.isAttached || !to.isAttached) return null
        val density = to.density()
        return to.localPositionOf(from, at * density) / density
    }

    private fun LayoutCoordinates.density(): Float = size.width.toFloat() / stage.metrics.width.value
}

/**
 * A stage for [ArxStage]. When the activity is made again, so is this, but the keys of its registry go on: what was
 * meant for the page before that isn't taken for this one.
 */
@Composable
public fun rememberStage(): Stage = rememberSaveable(saver = KEYS) { Stage() }

private val KEYS = Saver<Stage, Int>(save = { it.keys }, restore = { keys -> Stage().apply { after(keys) } })

/** Components below each other, each in the middle. Without a [gap] it is the one of the skin. */
@Composable
public fun ArxInAColumn(modifier: Modifier = Modifier, gap: Dp = Dp.Unspecified, content: @Composable () -> Unit) {
    Stack(gap.orTheme(), modifier, content)
}

/** Components beside each other in the middle, on as many lines as it takes. Without a [gap] it is the one of the skin. */
@Composable
public fun ArxInARow(modifier: Modifier = Modifier, gap: Dp = Dp.Unspecified, content: @Composable () -> Unit) {
    Line(gap.orTheme(), modifier, content)
}

internal fun Dp.orTheme(): Float? = if (this == Dp.Unspecified) null else value
