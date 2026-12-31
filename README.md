# Networking Studio · Dev. Sahil

**Free Open-Source Alternative to Bitten Tech Networking Studio**

[Launch the studio](https://network-studio.vercel.app/) · [Compare editions and browse the curriculum](https://network-studio.vercel.app/bitten-tech-networking-studio-alternative.html)

An independent browser-based project by Sahil Jangra. No affiliation with Bitten Tech. The project declares MIT in `package.json`. Third-party asset notices are listed below.

Try the [TCP 3-way handshake](https://network-studio.vercel.app/#/chapter/13/1), [DNS resolution visualizer](https://network-studio.vercel.app/#/chapter/16/1) or [HTTPS packet flow](https://network-studio.vercel.app/#/chapter/06/5). Pause at a packet, predict the reply, then advance one step to check your answer.

Open **index.html** in a modern browser. Keep the assets, css and js folders beside it. On Windows, **open_directly.bat** opens the same page. No account or installation is required.

The five parts contain 23 chapters and 114 interactive lessons. **All 23 chapters** jumps to the full catalog. **Open lessons** starts the first chapter in a part. **View chapters** lets you pick a topic. The lesson menu, previous and next buttons, and browser history all work offline.

**About Sahil** opens the creator profile at `#/about`. On a hosted page, the sidebar shows **Online** or **Offline** as reported by the browser. When you open the downloaded HTML directly, it shows **Local file**.

| Part | Chapters | Topics |
| --- | --- | --- |
| Network foundations | 01–06 | Devices, topologies, OSI and TCP/IP |
| Addressing & routing | 07–11 | Ethernet, IP, subnetting, routing and NAT |
| Transport & security | 12–15 | Ports, TCP, UDP and TLS |
| Application protocols | 16–20 | DNS, HTTP, email and remote access |
| Network defence | 21–23 | Enterprise infrastructure, firewalls and packet analysis |

## Learning and teaching

Each chapter begins with its lab open. Expand **Interactive chapter lab** to revisit it in later lessons. Wide diagrams can be scrolled horizontally on a phone. The terminal and Wireshark use simulations and built-in examples.

The last lesson and motion preference are saved in this browser when local storage is available. Moving the files, changing browsers or switching between the single file and project version can change which bookmark is available.

| Key | Action |
| --- | --- |
| / | Find a lesson or chapter |
| Left or right arrow | Go to the previous or next lesson |
| F | Toggle focus view |
| P | Toggle the flame cursor. Pause motion to keep the cursor without the trail. |
| ? | Open the studio guide |
| Escape | Close the current control or leave focus view |

## Project files

- `index.html` and `css/` define the shell and responsive layouts.
- `js/app.js` provides the roadmap, navigation, lesson views and quizzes.
- `js/data/chapters.js` contains the course material.
- `js/simulators/` contains the lab modules.
- `js/globe.js` and `assets/earth.svg` draw the course illustration. Its packet paths are schematic.
- `assets/fonts/LICENSE.txt` covers Inter. See `assets/WORLD-MAP-LICENSE.txt` for the Natural Earth land outlines.

To build a portable HTML copy with the styles, scripts, font, illustrations and notices embedded, run `node build-offline.js` with Node.js. This creates `Networking-Studio.html` in the project folder. You can pass an output path as the first argument.
