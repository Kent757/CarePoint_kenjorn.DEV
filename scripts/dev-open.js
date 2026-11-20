const { spawn } = require("child_process");

const url = "http://localhost:3000";

console.log("Starting CarePoint...");

const server = spawn("npm.cmd", ["run", "dev"], {
  stdio: "inherit",
  shell: true,
});

let browserOpened = false;
let attempts = 0;

async function openWhenReady() {
  while (!browserOpened && attempts < 60) {
    attempts++;

    try {
      const response = await fetch(url);

      if (response.ok) {
        browserOpened = true;
        console.log("CarePoint is ready!");

        spawn("cmd.exe", ["/c", "start", "", url], {
          detached: true,
          stdio: "ignore",
        }).unref();

        return;
      }
    } catch {
      // Server is still starting.
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  if (!browserOpened) {
    console.error("CarePoint did not start within 60 seconds.");
  }
}

server.on("exit", (code) => {
  console.log(`CarePoint server stopped: ${code}`);
});

openWhenReady();