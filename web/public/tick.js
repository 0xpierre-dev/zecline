// Keeps time for the page: a page in the background has its own timers slowed down, a worker does not.
setInterval(() => postMessage(0), 3000);
