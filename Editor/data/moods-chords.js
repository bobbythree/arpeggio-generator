// Each chord is voiced in semitones relative to C in the part's register.
// The same degree can move by a small interval instead of jumping whole octaves.
function chord(name, ...tones) {
    return { name, tones };
}

export const moods = {
    happy: {
        bpm: 120,
        chords: [
            chord('Cmaj9', 0, 4, 7, 11, 14),
            chord('G6', -5, 2, 4, 7, 11),
            chord('Am7', -3, 0, 4, 7, 12),
            chord('Fmaj7', 5, 9, 12, 16, 17),
        ],
    },
    sad: {
        bpm: 75,
        chords: [
            chord('Cm9', 0, 3, 7, 10, 14),
            chord('A♭maj7', -4, 0, 3, 7, 12),
            chord('E♭maj7', 3, 7, 10, 14, 15),
            chord('Gm7', -5, -2, 2, 5, 10),
        ],
    },
    angry: {
        bpm: 150,
        chords: [
            chord('C5', 0, 7, 12, 19, 24),
            chord('D♭5', 1, 8, 13, 20, 25),
            chord('Cm7', 0, 3, 7, 10, 12),
            chord('B♭5', -2, 5, 10, 17, 22),
        ],
    },
    nostalgic: {
        bpm: 95,
        chords: [
            chord('Cmaj7', 0, 4, 7, 11, 12),
            chord('Am9', -3, 0, 4, 7, 11),
            chord('Dm7', 2, 5, 9, 12, 14),
            chord('G7', -5, -1, 2, 5, 7),
        ],
    },
    serene: {
        bpm: 65,
        chords: [
            chord('Csus2', 0, 2, 7, 12, 14),
            chord('F6/9', 5, 9, 12, 14, 19),
            chord('Am7', -3, 0, 4, 7, 12),
            chord('Gsus4', -5, 0, 2, 7, 12),
        ],
    },
    spooky: {
        bpm: 85,
        chords: [
            chord('Cdim7', 0, 3, 6, 9, 12),
            chord('E♭dim7', 3, 6, 9, 12, 15),
            chord('D♭aug', 1, 5, 9, 13, 17),
            chord('G7♭9', -5, -1, 2, 5, 8),
        ],
    },
};
