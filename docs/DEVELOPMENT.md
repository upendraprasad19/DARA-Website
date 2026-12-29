# Development

Run commands from the repository root. Set PORT to override 4173 if another presentation is open. On PowerShell use $env:PORT=4180 before starting the server.

| Command              | Purpose                                                     |
| -------------------- | ----------------------------------------------------------- |
| npm run dev          | Start Vite with the local enquiry handler                   |
| npm run build        | Produce dist                                                |
| npm start            | Serve the latest build on loopback                          |
| npm run lint         | Check JavaScript                                            |
| npm run format       | Format tracked source and docs                              |
| npm run format:check | Check formatting without writing                            |
| npm test             | Test the built site in Chrome with desktop and touch inputs |
| npm run test:motion  | Check scroll pacing and reversible poses on a WebGL machine |

Build before testing. Tests start their own servers on ports 4296 and 4297. Screenshots go to test-results. Run motion checks with hardware acceleration and little background load. For a Windows presentation, install dependencies and build before opening Present.cmd.

## Enquiries

The local server writes clinic.jsonl and supplier.jsonl under Dentara-Enquiries beside the repository. Set DENTARA_INBOX to override the folder outside the web root. The touch tests use a temporary folder. No email is sent.
