// Timed tests: the cognitive test, the English test and the critical thinking tests.
// Each test is a JSON file in this folder. `minutes` is the starting time limit; the teacher can change it
// in the teacher dashboard (Tests tab). `answer` is the index of the right option (0 = A).
// A test with an "audio" field (the listening test) opens when that field has the recording's address,
// for example "/audio/listening-1.mp3" for a file saved in public/audio/.
import cognitive from './cognitive.json'
import english from './english.json'
import listening from './english-listening.json'
import thinking1 from './thinking-1.json'
import thinking2 from './thinking-2.json'
import thinking3 from './thinking-3.json'

export const TEST_PASS_PERCENT = 75

export const tests = [cognitive, english, listening, thinking1, thinking2, thinking3].map((t) => ({
  ...t,
  questions: t.sections.flatMap((s) => s.questions),
  // The listening test waits for its recording.
  ready: !('audio' in t) || Boolean(t.audio),
}))

export const findTest = (id) => tests.find((t) => t.id === id)
