#!/usr/bin/env node

import chalk from "chalk";
import inquirer from "inquirer";
import readline from "readline";

// ─── Backspace Key Helper ────────────────────────────────────────────────────

const BACK = Symbol("BACK");

function onBackspace(callback) {
  readline.emitKeypressEvents(process.stdin);
  if (process.stdin.isTTY) process.stdin.setRawMode(true);

  const handler = (str, key) => {
    if (key && key.name === "backspace") {
      process.stdin.removeListener("keypress", handler);
      if (process.stdin.isTTY) process.stdin.setRawMode(false);
      callback();
    }
  };
  process.stdin.on("keypress", handler);

  return () => {
    process.stdin.removeListener("keypress", handler);
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
  };
}

async function prompt(questions) {
  return new Promise((resolve) => {
    let cancelled = false;

    const cleanup = onBackspace(() => {
      cancelled = true;
      process.stdin.emit("keypress", "\x03", { name: "c", ctrl: true });
      setTimeout(() => resolve(BACK), 50);
    });

    inquirer.prompt(questions).then((answers) => {
      if (!cancelled) {
        cleanup();
        resolve(answers);
      }
    }).catch(() => {
      if (!cancelled) resolve(BACK);
    });
  });
}

// ─── Command Database ────────────────────────────────────────────────────────

const commands = [
  {
    name: "ls",
    description: "List directory contents",
    category: "Files",
    distros: ["All"],
    usage: "ls [options] [path]",
    examples: ["ls", "ls -la", "ls /home/user"],
    flags: ["-l (long format)", "-a (show hidden)", "-h (human readable sizes)"],
  },
  {
    name: "cd",
    description: "Change the current directory",
    category: "Files",
    distros: ["All"],
    usage: "cd [directory]",
    examples: ["cd /home", "cd ..", "cd ~"],
    flags: [".. (go up one level)", "~ (home directory)", "- (previous directory)"],
  },
  {
    name: "grep",
    description: "Search for a pattern in files or output",
    category: "Search",
    distros: ["All"],
    usage: "grep [options] pattern [file]",
    examples: ["grep 'hello' file.txt", "ls | grep '.js'", "grep -r 'todo' ./src"],
    flags: ["-r (recursive)", "-i (case insensitive)", "-n (show line numbers)"],
  },
  {
    name: "apt",
    description: "Package manager for Debian/Ubuntu-based distros",
    category: "Packages",
    distros: ["Ubuntu", "Debian", "Linux Mint", "Pop!_OS"],
    usage: "sudo apt [command] [package]",
    examples: ["sudo apt update", "sudo apt install vim", "sudo apt remove firefox"],
    flags: ["update (refresh package list)", "install (install a package)", "remove (uninstall a package)", "upgrade (upgrade all packages)"],
  },
  {
    name: "pacman",
    description: "Package manager for Arch-based distros",
    category: "Packages",
    distros: ["Arch Linux", "Manjaro", "EndeavourOS"],
    usage: "sudo pacman [options] [package]",
    examples: ["sudo pacman -Syu", "sudo pacman -S vim", "sudo pacman -R firefox"],
    flags: ["-S (install)", "-R (remove)", "-Syu (full system upgrade)", "-Ss (search)"],
  },
  {
    name: "dnf",
    description: "Package manager for Fedora/RHEL-based distros",
    category: "Packages",
    distros: ["Fedora", "RHEL", "CentOS"],
    usage: "sudo dnf [command] [package]",
    examples: ["sudo dnf update", "sudo dnf install vim", "sudo dnf remove firefox"],
    flags: ["update (upgrade packages)", "install (install a package)", "remove (uninstall)"],
  },
  {
    name: "chmod",
    description: "Change file permissions",
    category: "Permissions",
    distros: ["All"],
    usage: "chmod [permissions] [file]",
    examples: ["chmod +x script.sh", "chmod 755 file.txt", "chmod -R 644 ./folder"],
    flags: ["+x (add execute)", "-R (recursive)", "755 (rwxr-xr-x)", "644 (rw-r--r--)"],
  },
  {
    name: "ps",
    description: "Show running processes",
    category: "System",
    distros: ["All"],
    usage: "ps [options]",
    examples: ["ps aux", "ps aux | grep node", "ps -e"],
    flags: ["a (all users)", "u (show user)", "x (include background processes)"],
  },
  {
    name: "kill",
    description: "Terminate a process by its PID",
    category: "System",
    distros: ["All"],
    usage: "kill [options] PID",
    examples: ["kill 1234", "kill -9 1234", "kill -l"],
    flags: ["-9 (force kill)", "-l (list signals)", "-15 (graceful stop, default)"],
  },
  {
    name: "curl",
    description: "Transfer data from or to a server",
    category: "Networking",
    distros: ["All"],
    usage: "curl [options] [url]",
    examples: ["curl https://example.com", "curl -O https://example.com/file.zip", "curl -X POST -d 'data' https://api.example.com"],
    flags: ["-O (save to file)", "-X (HTTP method)", "-d (send data)", "-H (set header)"],
  },
  {
    name: "ssh",
    description: "Connect to a remote machine securely",
    category: "Networking",
    distros: ["All"],
    usage: "ssh [user]@[host]",
    examples: ["ssh user@192.168.1.1", "ssh -p 2222 user@server.com", "ssh -i key.pem user@host"],
    flags: ["-p (port)", "-i (identity/key file)", "-L (local port forwarding)"],
  },
  {
    name: "df",
    description: "Show disk space usage",
    category: "System",
    distros: ["All"],
    usage: "df [options]",
    examples: ["df -h", "df -h /home"],
    flags: ["-h (human readable)", "-T (show filesystem type)"],
  },
  {
    name: "top",
    description: "Display live system resource usage",
    category: "System",
    distros: ["All"],
    usage: "top",
    examples: ["top", "top -u username"],
    flags: ["-u (filter by user)", "q (quit)", "k (kill process while running)"],
  },
];

// ─── Display a Command ───────────────────────────────────────────────────────

function displayCommand(cmd) {
  console.log("\n" + chalk.bgCyan.black.bold(` ${cmd.name} `) + "  " + chalk.gray(cmd.category));
  console.log(chalk.white.bold("\n📖 Description:"));
  console.log("  " + chalk.white(cmd.description));
  console.log(chalk.white.bold("\n💻 Usage:"));
  console.log("  " + chalk.yellow(cmd.usage));
  console.log(chalk.white.bold("\n🌍 Works on:"));
  console.log("  " + cmd.distros.map(d => chalk.green(d)).join(", "));
  console.log(chalk.white.bold("\n✏️  Examples:"));
  cmd.examples.forEach(e => console.log("  " + chalk.cyan("$ ") + chalk.white(e)));
  console.log(chalk.white.bold("\n🚩 Common flags:"));
  cmd.flags.forEach(f => console.log("  " + chalk.magenta("•") + " " + chalk.white(f)));
  console.log("");
}

function backHint() {
  console.log(chalk.gray("  (Press BACKSPACE to go back)\n"));
}

// ─── Menus ───────────────────────────────────────────────────────────────────

async function searchCommands() {
  console.clear();
  backHint();

  const res = await prompt([{ type: "input", name: "query", message: "Search for a command:" }]);
  if (res === BACK) return mainMenu();

  const results = commands.filter(c =>
    c.name.includes(res.query.toLowerCase()) ||
    c.description.toLowerCase().includes(res.query.toLowerCase()) ||
    c.category.toLowerCase().includes(res.query.toLowerCase())
  );

  if (results.length === 0) {
    console.log(chalk.red("\n  No commands found.\n"));
    await new Promise(r => setTimeout(r, 1200));
    return searchCommands();
  }

  backHint();
  const chosen = await prompt([{
    type: "list",
    name: "chosen",
    message: `Found ${results.length} result(s):`,
    choices: results.map(c => ({ name: `${chalk.cyan(c.name.padEnd(12))} ${chalk.gray(c.description)}`, value: c })),
  }]);
  if (chosen === BACK) return searchCommands();

  displayCommand(chosen.chosen);
  await afterView(() => searchCommands());
}

async function browseByCategory() {
  console.clear();
  backHint();

  const categories = [...new Set(commands.map(c => c.category))];
  const cat = await prompt([{ type: "list", name: "category", message: "Pick a category:", choices: categories }]);
  if (cat === BACK) return mainMenu();

  backHint();
  const filtered = commands.filter(c => c.category === cat.category);
  const chosen = await prompt([{
    type: "list",
    name: "chosen",
    message: `Commands in ${chalk.cyan(cat.category)}:`,
    choices: filtered.map(c => ({ name: `${chalk.cyan(c.name.padEnd(12))} ${chalk.gray(c.description)}`, value: c })),
  }]);
  if (chosen === BACK) return browseByCategory();

  displayCommand(chosen.chosen);
  await afterView(() => browseByCategory());
}

async function browseByDistro() {
  console.clear();
  backHint();

  const distros = [...new Set(commands.flatMap(c => c.distros))].filter(d => d !== "All");
  const dist = await prompt([{ type: "list", name: "distro", message: "Pick a distro:", choices: ["All", ...distros] }]);
  if (dist === BACK) return mainMenu();

  backHint();
  const filtered = dist.distro === "All"
    ? commands
    : commands.filter(c => c.distros.includes("All") || c.distros.includes(dist.distro));

  const chosen = await prompt([{
    type: "list",
    name: "chosen",
    message: `Commands for ${chalk.cyan(dist.distro)}:`,
    choices: filtered.map(c => ({ name: `${chalk.cyan(c.name.padEnd(12))} ${chalk.gray(c.description)}`, value: c })),
  }]);
  if (chosen === BACK) return browseByDistro();

  displayCommand(chosen.chosen);
  await afterView(() => browseByDistro());
}

async function afterView(goBack) {
  backHint();
  const res = await prompt([{
    type: "list",
    name: "next",
    message: "What next?",
    choices: ["Back to main menu", "Quit"],
  }]);

  if (res === BACK) return goBack();
  if (res.next === "Back to main menu") return mainMenu();
  goodbye();
}

function goodbye() {
  console.log(chalk.cyan("\n  Thanks for using Linux Command Ref! Happy hacking 🐧\n"));
  process.exit(0);
}

// ─── Main Menu ───────────────────────────────────────────────────────────────

async function mainMenu() {
  console.clear();
  console.log(chalk.cyan.bold("╔══════════════════════════════════╗"));
  console.log(chalk.cyan.bold("║   🐧  Linux Command Reference    ║"));
  console.log(chalk.cyan.bold("╚══════════════════════════════════╝"));
  console.log(chalk.gray(`  ${commands.length} commands loaded\n`));

  const res = await prompt([{
    type: "list",
    name: "action",
    message: "What do you want to do?",
    choices: [
      "🔍  Search commands",
      "📂  Browse by category",
      "🐧  Browse by distro",
      "❌  Quit",
    ],
  }]);

  if (res === BACK) return mainMenu();
  if (res.action.includes("Search")) await searchCommands();
  else if (res.action.includes("category")) await browseByCategory();
  else if (res.action.includes("distro")) await browseByDistro();
  else goodbye();
}

mainMenu();