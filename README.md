# Meno

**Every classroom is a different question.** Meno is a voice-first way for teachers to find classroom technology that fits their class. Instead of a questionnaire, a six-question spoken dialogue (*Maieutic*) draws out how the class works. Each phrase lands on a ten-dimension fit space. Tools are ranked by the angle between the class and the tool, then weighted by evidence and filtered by safety gates.

Built for the EduX Challenge, Track 2. The catalogue and scores are illustrative. The fit metric is v0 and will be replaced by the separately developed evaluation metric.

## Run

Use Node.js 22 or newer and Chrome or Edge, which provide speech recognition.

```sh
npm install
npm run dev
```

Open the printed address and allow the microphone. Without speech recognition (Firefox) or microphone access, the dialogue switches to typing.

## Demo controls

| Where | Control | Action |
| --- | --- | --- |
| Landing | ← / → or the pill | Move between Meno, Method and About |
| Landing | `?demo` in the URL | Begin the dialogue with the scripted autopilot |
| Landing | Sun or moon icon in the pill | Switches between light (default) and dark |
| Anywhere | Speaker icon or `M` | Mutes or unmutes the dial clicks |
| Dialogue | Pause speaking | Moves on after a short countdown |
| Dialogue | `Enter` or **Next** | Moves on now |
| Dialogue | `D` or **Demo** | Toggles the autopilot (a Year 9 physics teacher) |
| Dialogue | `T` or **Type** | Switches between speaking and typing |
| Anywhere in the session | `Esc` | Returns to the landing page |
| Results | Hover a tool or a dot | Links the list, the sphere and the dimension bars |
| Results | Document icon | Opens the references |

## How it works

- `src/components/experience.tsx` is the stage. It runs the page transitions: the page shrinks into a card, wipes up to a placeholder, the next page wipes in from below, and the card grows back.
- `src/components/orb/engine.ts` draws the orb, a latitude-ring dot sphere shared by every view. While thinking it works like a dial. Two parallel rings stay lit and tick through one full turn, with a click per step from `src/lib/sound.ts`. Then the sphere snaps to a new orientation. Voice loudness makes it ripple while listening. In results it becomes the fit space, where each tool sits at its true angle θ from the classroom.
- `src/lib/interpret.ts` reads answers deterministically, using phrases, negation and the framing of each question.
- `src/lib/match.ts` computes fit = cos θ × evidence weight × context, applies the age and generative-AI gates, and projects the space to 3-D.
- `src/lib/references.ts` lists the papers behind each dimension, the metric and the gates.
- The figures on the Method and About pages are from [Hairline](https://github.com/lucasmarkes/hairline) (MIT).

## Verify

```sh
npm run typecheck
npm run lint
npm test
npm run build
```
