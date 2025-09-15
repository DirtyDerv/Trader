<<<<<<< HEAD
let isPaused = false;

function pauseExecution() {
  isPaused = true;
  console.log('[Control] Execution paused');
}

function resumeExecution() {
  isPaused = false;
  console.log('[Control] Execution resumed');
}

function getExecutionState() {
  return isPaused ? 'paused' : 'active';
}

function shouldExecute() {
  return !isPaused;
}

module.exports = {
  pauseExecution,
  resumeExecution,
  getExecutionState,
  shouldExecute
=======
let isPaused = false;

function pauseExecution() {
  isPaused = true;
  console.log('[Control] Execution paused');
}

function resumeExecution() {
  isPaused = false;
  console.log('[Control] Execution resumed');
}

function getExecutionState() {
  return isPaused ? 'paused' : 'active';
}

function shouldExecute() {
  return !isPaused;
}

module.exports = {
  pauseExecution,
  resumeExecution,
  getExecutionState,
  shouldExecute
>>>>>>> 2e924de90e3fbd26633bb9d1c25e7477b9ab36e6
};