<div align="center">

# OnAirSimulator

**Learn live production by playing: build the control room, plug in the right cables and go on air.**

[🇧🇷 Português](README.md) · 🇺🇸 English · [🇪🇸 Español](README.es.md)

[![Play now](https://img.shields.io/badge/▶_play_now-GitHub_Pages-ffb21e?style=for-the-badge)](https://onairsimulator.com/)
[![All rights reserved](https://img.shields.io/badge/©-all_rights_reserved-2fcf63?style=for-the-badge)](LICENSE)
[![Send your idea](https://img.shields.io/badge/💡_send_your_idea-issues-4aa3ff?style=for-the-badge)](https://github.com/wesleyfernandess/OnAirSimulator/issues/new/choose)

</div>

> The game is currently in Brazilian Portuguese. Translating the game itself is on the roadmap, and help is welcome!

---

## ▶ Play

| Mode | Link |
|---|---|
| **Control room setup** | https://onairsimulator.com/ |
| **Live switching simulator** | https://onairsimulator.com/simulador-corte/ |

Runs in the browser, on desktop or mobile. No install, no account. Your progress is saved in your browser.

---

## 🎬 What it is

OnAirSimulator is a free, open-source game for anyone who wants to learn the **logic of live production**: events, livestreams, church services, talks and broadcasts.

Many people start in AV without understanding the signal path: which cable to use, where each thing plugs in, why the camera doesn't show up in the switcher, why the mic doesn't reach the stream. Here you learn by doing, with no risk of taking down a real event.

It works like the classic **pipe puzzle**: each cable is a pipe and the signal is the water. It has to flow from the cameras and microphones all the way to the internet.

---

## 🕹️ How it works

### 1. Control room setup
1. **Read the brief.** A client sends the event rundown: opening slate, host with a wireless mic, videos, a speaker with slides, 3 cameras, ambient audio. The brief also covers the venue: how many power outlets, where the internet drop is.
2. **Pick your gear.** The catalog has generic equipment: cameras, lenses, converters, capture cards, a hardware switcher, a production PC, a laptop, microphones, a wireless receiver, an audio interface, a router, power strips, tripods and even the operator.
3. **Plug in the cables.** Drag from one port to another, or tap one port and then the other. Only **an output into an input of the same type** fits. If you get it wrong, the game explains why, for example: *"HDMI doesn't plug into SDI. Use an HDMI → SDI converter."*
4. **Mind what makes it all work.** No power, no device. A wireless mic needs batteries and a receiver. An interchangeable-lens camera needs a lens.
5. **Test the stream.** The signal flows through the cables to the internet. If every checklist item passes, you're **on air**. You also see what your setup cost, compared with a reference setup.

**Cable colors**

| Color | Type | Used for |
|---|---|---|
| 🟡 | SDI | Professional video, long runs |
| 🔵 | HDMI | Cameras and laptops, short runs |
| 🟣 | XLR | Microphones and balanced audio |
| ⚪ | USB | Interfaces and capture devices |
| 🟢 | Network | Internet and streaming |
| 🔴 | Power | Outlets and power strips |
| 🟠 | PCIe | Capture card inside the PC |
| 🌸 | RF | Wireless mic ↔ receiver |

### 2. Live switching simulator
You run the switcher. The director calls the shots out loud: *"Ready 2… Take!"*, *"Dissolve"*, *"Key the lower third"*. Mid-show, a camera loses focus and you have to get off it fast. At the end you see your hits, mistakes and reaction time. The director's voice is recorded in English, Portuguese and Spanish.

| Key | Action |
|---|---|
| `1`–`5` | Camera to preview |
| `Shift` + `1`–`5` | Hot cut to program |
| `Space` | CUT |
| `Enter` | AUTO (dissolve) |
| `G` | Lower third on/off |
| `F` | Fade to black |

Works with **Stream Deck**: set each button to the *Hotkey* action with these keys.

---

## 🌐 Languages

The game is in **Portuguese, English and Spanish**. Switch with the 🌐 selector at the top of the screen; your choice is saved. In the cutting simulator, the same selector changes the director's voice.

More languages (Italian, Japanese…) can come step by step. Found an odd translation or want a new language? Open an issue with the **🌐 Translation** template and, for technical terms, tell us what crews call it in your country.

## 💡 Send your ideas

The game grows with the experience of people who work in live production. Play it, and if you have an idea or a suggestion, or you find a problem, just send it. **No coding needed.** You can write in English, Portuguese or Spanish.

Open one at **[Issues → New issue](https://github.com/wesleyfernandess/OnAirSimulator/issues/new/choose)** and pick a template:

- 🎛️ **New equipment:** a generic device (no brands) with its inputs, outputs, approximate daily rental price and what it teaches.
- 🎬 **Level idea:** an event you've worked (podcast, church service, concert, graduation…) with the rundown, the venue and what needs to go on air.
- 💡 **Suggestion:** any idea to make the game better or more fun.
- 🐞 **Bug:** what you did, what you expected and what happened. A screenshot helps a lot.

Like someone else's idea? Upvote it with 👍 and comment. The most voted ideas go into the game first.

You need a free GitHub account to open an issue. More details in **[CONTRIBUTING.md](CONTRIBUTING.md)** (in Portuguese).

---

## 🗺️ Roadmap

- [x] **v0.1:** Level 1 "Forum with a talk", free-form setup, setup cost, switching simulator
- [ ] **v0.2:** more levels (podcast, church, concert), progressive hints, player feedback, game translation
- [ ] **v0.3:** budget: points become production-company money, each event has a budget, paid crew, efficiency stars, login and leaderboard
- [ ] **v0.4:** realism: cable length, phantom power, redundancy (UPS, backup internet), surprise failures
- [ ] **v0.5:** integration: the setup you build becomes the sources in the switching simulator

---

## 📄 License

© Wesley Fernandes. All rights reserved ([LICENSE](LICENSE)). The code is visible for reference, but the only official version is the link above. To use the game in courses or training, contact the author. Equipment and prices in the game are generic and fictional. The director's voice and some icons were generated with [ElevenLabs](https://elevenlabs.io).

Created by [Wesley Fernandes](https://github.com/wesleyfernandess), with ideas from the live production community.
