package net.arxenal

import net.arxenal.math.MiddleC
import net.arxenal.math.Music

// The names of notes, which are words: C# can be Do#

private val SHARPS = listOf(
    Word.NoteC, Word.NoteCSharp, Word.NoteD, Word.NoteDSharp, Word.NoteE, Word.NoteF,
    Word.NoteFSharp, Word.NoteG, Word.NoteGSharp, Word.NoteA, Word.NoteASharp, Word.NoteB,
)
private val FLATS = listOf(
    Word.NoteC, Word.NoteDFlat, Word.NoteD, Word.NoteEFlat, Word.NoteE, Word.NoteF,
    Word.NoteGFlat, Word.NoteG, Word.NoteAFlat, Word.NoteA, Word.NoteBFlat, Word.NoteB,
)

internal fun Component.pitchWord(note: Int, flats: Boolean): String = word((if (flats) FLATS else SHARPS)[note.mod(12)])

internal fun Component.noteText(note: Int, middle: MiddleC, flats: Boolean = false): String =
    word(Word.NoteName, pitchWord(note, flats), "${Music.octaveOf(note, middle)}")

// Whether one of these, from 0 to 11, has this name
internal fun List<Int>.hasPitch(note: Int): Boolean = any { it.mod(12) == note.mod(12) }
