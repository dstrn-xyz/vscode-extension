/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const fs = require('fs');
const path = require('path');

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === 'EPERM');
  }
}

function isPlainObject(value) {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function readJsonSnapshot(filePath) {
  if (!filePath) return { status: 'missing', data: null };
  let raw;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') return { status: 'missing', data: null };
    return { status: 'invalid', data: null };
  }

  try {
    const parsed = JSON.parse(raw);
    return isPlainObject(parsed) ? { status: 'ok', data: parsed } : { status: 'invalid', data: null };
  } catch {
    return { status: 'invalid', data: null };
  }
}

class RuntimeMonitor {
  constructor(workspaceRoot, indexer, pidChecker = isPidAlive) {
    this.workspaceRoot = workspaceRoot;
    this.indexer = indexer;
    this.pidChecker = pidChecker;
    this.listeners = new Set();
    this.livenessTimer = null;
    this.state = {
      queue: this.buildEmptyQueueState(),
      schedule: this.buildEmptyScheduleState()
    };
    this._lastStateJson = JSON.stringify(this.state);

    if (this.indexer && typeof this.indexer.onChange === 'function') {
      this._unsubscribeIndexer = this.indexer.onChange(() => {
        this.refresh();
      });
    }
  }

  buildEmptyQueueState() {
    const driver = this.indexer?.envInfo?.queueDriver || 'memory';
    return {
      running: false,
      pid: null,
      driver,
      queue: 'default',
      maxWorkers: 0,
      activeWorkers: 0,
      idleWorkers: 0,
      totalWorkers: 0,
      activeJobs: [],
      pending: null,
      retries: null,
      updatedAt: null
    };
  }

  buildEmptyScheduleState() {
    return {
      active: false,
      pid: null,
      updatedAt: null,
      tasks: []
    };
  }

  onChange(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      try {
        listener(this.state);
      } catch {
        // isolate subscriber errors
      }
    }
  }

  refresh() {
    if (!this.workspaceRoot) return this.state;

    const queuePath = path.join(this.workspaceRoot, 'storage', 'framework', 'queue-status.json');
    const schedulePath = path.join(this.workspaceRoot, 'storage', 'framework', 'schedule-status.json');

    const nextQueue = this.resolveNextQueueState(readJsonSnapshot(queuePath));
    const nextSchedule = this.resolveNextScheduleState(readJsonSnapshot(schedulePath));
    this.state = { queue: nextQueue, schedule: nextSchedule };

    this.syncLivenessTimer();
    const nextJson = JSON.stringify(this.state);
    if (nextJson !== this._lastStateJson) {
      this._lastStateJson = nextJson;
      this.notify();
    }
    return this.state;
  }

  resolveNextQueueState(readResult) {
    if (readResult.status === 'invalid' && this.state.queue.running && this.pidChecker(this.state.queue.pid)) {
      return this.state.queue;
    }
    return this.readQueueState(readResult.data);
  }

  resolveNextScheduleState(readResult) {
    if (readResult.status === 'invalid' && this.state.schedule.active && this.pidChecker(this.state.schedule.pid)) {
      return this.state.schedule;
    }
    return this.readScheduleState(readResult.data);
  }

  readQueueState(snapshot) {
    const fallbackDriver = this.indexer?.envInfo?.queueDriver || 'memory';
    if (!snapshot) return this.buildEmptyQueueState();

    const alive = Boolean(snapshot.pid && !snapshot.stopped && snapshot.running !== false && this.pidChecker(snapshot.pid));
    const activeJobs = alive && Array.isArray(snapshot.activeJobs) ? snapshot.activeJobs : [];

    return {
      running: alive,
      pid: alive ? snapshot.pid : null,
      driver: alive ? (snapshot.driver || fallbackDriver) : fallbackDriver,
      queue: snapshot.queue || 'default',
      maxWorkers: snapshot.maxWorkers ?? 0,
      activeWorkers: alive ? (snapshot.activeWorkers ?? activeJobs.length) : 0,
      idleWorkers: alive ? (snapshot.idleWorkers ?? 0) : 0,
      totalWorkers: alive ? (snapshot.totalWorkers ?? 0) : 0,
      activeJobs,
      pending: alive && snapshot.pending !== undefined ? snapshot.pending : null,
      retries: alive && snapshot.retries !== undefined ? snapshot.retries : null,
      updatedAt: snapshot.updatedAt || null
    };
  }

  readScheduleState(snapshot) {
    const staticTasks = this.indexer?.scheduledTasks || [];
    const persistedTasks = isPlainObject(snapshot?.tasks) ? snapshot.tasks : {};
    const alive = Boolean(snapshot?.pid && snapshot.started !== false && this.pidChecker(snapshot.pid));

    const mergedByName = new Map();
    for (const task of staticTasks) {
      mergedByName.set(task.name, {
        name: task.name,
        expression: task.expression,
        running: false,
        lastRun: null,
        nextRun: null,
        lastStatus: null,
        lastExitCode: null,
        lastDurationMs: null,
        lastError: null,
        file: task.file,
        line: task.line
      });
    }

    for (const [name, live] of Object.entries(persistedTasks)) {
      if (!isPlainObject(live)) continue;
      const base = mergedByName.get(name) || { name, file: null, line: 0 };
      const rawStatus = live.lastStatus ?? null;
      const lastStatus = !alive && rawStatus === 'running' ? 'interrupted' : rawStatus;
      mergedByName.set(name, {
        ...base,
        name: live.name || name,
        expression: live.expression || base.expression || 'scheduled',
        running: alive ? Boolean(live.running) : false,
        lastRun: live.lastRun ?? null,
        nextRun: live.nextRun ?? null,
        lastStatus,
        lastExitCode: live.lastExitCode ?? null,
        lastDurationMs: live.lastDurationMs ?? null,
        lastError: live.lastError ?? null
      });
    }

    return {
      active: alive,
      pid: alive ? snapshot.pid : null,
      updatedAt: snapshot?.updatedAt || null,
      tasks: Array.from(mergedByName.values())
    };
  }

  syncLivenessTimer() {
    const shouldWatch = this.state.queue.running || this.state.schedule.active;
    if (shouldWatch && !this.livenessTimer) {
      this.livenessTimer = setInterval(() => this.checkPidLiveness(), 3000);
      if (typeof this.livenessTimer.unref === 'function') {
        this.livenessTimer.unref();
      }
      return;
    }

    if (!shouldWatch && this.livenessTimer) {
      clearInterval(this.livenessTimer);
      this.livenessTimer = null;
    }
  }

  checkPidLiveness() {
    let nextQueue = this.state.queue;
    let nextSchedule = this.state.schedule;

    if (nextQueue.running && !this.pidChecker(nextQueue.pid)) {
      nextQueue = {
        ...nextQueue,
        running: false,
        pid: null,
        driver: this.indexer?.envInfo?.queueDriver || 'memory',
        activeWorkers: 0,
        idleWorkers: 0,
        totalWorkers: 0,
        activeJobs: [],
        pending: null,
        retries: null
      };
    }

    if (nextSchedule.active && !this.pidChecker(nextSchedule.pid)) {
      nextSchedule = {
        ...nextSchedule,
        active: false,
        pid: null,
        tasks: nextSchedule.tasks.map(t => ({
          ...t,
          running: false,
          lastStatus: t.lastStatus === 'running' ? 'interrupted' : t.lastStatus
        }))
      };
    }

    this.state = { queue: nextQueue, schedule: nextSchedule };
    this.syncLivenessTimer();
    const nextJson = JSON.stringify(this.state);
    if (nextJson !== this._lastStateJson) {
      this._lastStateJson = nextJson;
      this.notify();
    }
  }

  dispose() {
    if (this.livenessTimer) {
      clearInterval(this.livenessTimer);
      this.livenessTimer = null;
    }
    if (this._unsubscribeIndexer) {
      this._unsubscribeIndexer();
      this._unsubscribeIndexer = null;
    }
    this.listeners.clear();
  }
}

module.exports = {
  RuntimeMonitor
};
