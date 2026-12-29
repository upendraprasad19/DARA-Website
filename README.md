# DARA 01 · Dentara Robotics

A twelve-chapter interactive robotics concept with a closing contact view. Vite builds the site from JavaScript, Three.js and GSAP. The imagery, dialogue and robot behavior illustrate a prototype in testing.

## Start locally

Use Node.js 22.18 or newer in the 22.x line, npm and a current Chrome installation for tests.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:4173. Scroll or swipe to move through the story. After four seconds of inactivity following a scroll, the guided tour continues from that position. Scroll to take control again. Stop tour keeps automatic playback off until you choose Tour. Reduced motion disables automatic tours.

Sound starts when the browser permits it. If you see Tap sound, use the sound button to start playback. Muting stays in effect as you navigate and switch tabs.

## Developer guide

- [Architecture and file map](docs/ARCHITECTURE.md)
- [Local testing and troubleshooting](docs/DEVELOPMENT.md)
- [Deployment and rollback](docs/DEPLOYMENT.md)
- [Contribution workflow](CONTRIBUTING.md)
- [Third-party notices](notices/)

The hosted concept disables enquiry collection. Use only fictional details for local tests. Never enter patient information.
