/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const path = require('path');

function formatClock(timestamp) {
  if (!timestamp) return 'never';
  const d = new Date(timestamp);
  if (Number.isNaN(d.getTime())) return 'unknown';
  return d.toISOString().replace('T', ' ').slice(11, 19);
}

class DframeworkRuntimeMonitorProvider {
  constructor(monitor, workspaceRoot) {
    this.monitor = monitor;
    this.workspaceRoot = workspaceRoot;
    this._onDidChangeTreeData = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChangeTreeData.event;

    if (this.monitor && typeof this.monitor.onChange === 'function') {
      this.monitor.onChange(() => this.refresh());
    }
  }

  refresh() {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element) {
    return element;
  }

  getChildren(element) {
    if (!element) {
      return this.getRootCategories();
    }
    if (element.contextValue === 'runtime-queue') {
      return this.getQueueItems();
    }
    if (element.contextValue === 'runtime-schedule') {
      return this.getScheduleItems();
    }
    return [];
  }

  getRootCategories() {
    const state = this.monitor.state;
    const queueCat = new vscode.TreeItem('queue & workers', vscode.TreeItemCollapsibleState.Expanded);
    queueCat.contextValue = 'runtime-queue';
    queueCat.description = state.queue.running ? `running (pid ${state.queue.pid})` : 'offline';
    queueCat.iconPath = new vscode.ThemeIcon(
      state.queue.running ? 'pulse' : 'circle-slash',
      state.queue.running ? new vscode.ThemeColor('testing.iconPassed') : undefined
    );

    const scheduleCat = new vscode.TreeItem('scheduled tasks', vscode.TreeItemCollapsibleState.Expanded);
    scheduleCat.contextValue = 'runtime-schedule';
    const taskCount = state.schedule.tasks.length;
    scheduleCat.description = state.schedule.active
      ? `active (${taskCount})`
      : `offline (${taskCount})`;
    scheduleCat.iconPath = new vscode.ThemeIcon(
      state.schedule.active ? 'clock' : 'watch',
      state.schedule.active ? new vscode.ThemeColor('testing.iconPassed') : undefined
    );

    return [queueCat, scheduleCat];
  }

  getQueueItems() {
    const q = this.monitor.state.queue;
    const items = [];

    const statusItem = new vscode.TreeItem('worker pool', vscode.TreeItemCollapsibleState.None);
    statusItem.description = q.running ? `running (pid ${q.pid})` : 'offline';
    statusItem.iconPath = new vscode.ThemeIcon(
      q.running ? 'pass' : 'circle-outline',
      q.running ? new vscode.ThemeColor('testing.iconPassed') : undefined
    );
    statusItem.tooltip = q.updatedAt ? `last update: ${formatClock(q.updatedAt)}` : 'no runtime snapshot yet';
    items.push(statusItem);

    const driverItem = new vscode.TreeItem('driver', vscode.TreeItemCollapsibleState.None);
    driverItem.description = q.driver;
    driverItem.iconPath = new vscode.ThemeIcon('database');
    if (q.driver === 'database') {
      driverItem.tooltip = 'database queue worker pool status from storage/framework/queue-status.json';
    }
    items.push(driverItem);

    const workersItem = new vscode.TreeItem('workers', vscode.TreeItemCollapsibleState.None);
    workersItem.description = `${q.activeWorkers} active / ${q.idleWorkers} idle / ${q.maxWorkers} max`;
    workersItem.iconPath = new vscode.ThemeIcon('server-process');
    items.push(workersItem);

    if (q.pending !== null || q.retries !== null) {
      const countsItem = new vscode.TreeItem('queued jobs', vscode.TreeItemCollapsibleState.None);
      countsItem.description = `${q.pending ?? 0} pending, ${q.retries ?? 0} retrying`;
      countsItem.iconPath = new vscode.ThemeIcon('tasklist');
      items.push(countsItem);
    }

    if (q.activeJobs.length > 0) {
      for (const jobName of q.activeJobs) {
        const jobItem = new vscode.TreeItem(jobName, vscode.TreeItemCollapsibleState.None);
        jobItem.description = 'running';
        jobItem.iconPath = new vscode.ThemeIcon('sync~spin');
        items.push(jobItem);
      }
    }

    return items;
  }

  getScheduleItems() {
    const s = this.monitor.state.schedule;
    if (s.tasks.length === 0) {
      const empty = new vscode.TreeItem('no scheduled tasks', vscode.TreeItemCollapsibleState.None);
      empty.description = 'console/Schedule.js';
      empty.iconPath = new vscode.ThemeIcon('info');
      return [empty];
    }

    return s.tasks.map(task => {
      const item = new vscode.TreeItem(task.name, vscode.TreeItemCollapsibleState.None);
      const statusText = this.formatTaskStatus(task);
      item.description = `${task.expression} (${statusText})`;
      item.iconPath = this.getTaskIcon(task);
      item.tooltip = this.buildTaskTooltip(task);

      if (task.file || this.workspaceRoot) {
        const targetFile = task.file || path.join(this.workspaceRoot, 'console', 'Schedule.js');
        item.command = {
          command: 'vscode.open',
          title: 'open schedule',
          arguments: [
            vscode.Uri.file(targetFile),
            { selection: new vscode.Range(task.line || 0, 0, task.line || 0, 0) }
          ]
        };
      }

      return item;
    });
  }

  formatTaskStatus(task) {
    if (task.running) return 'running';
    if (!task.lastStatus) return 'idle';
    if (task.lastStatus === 'interrupted') return 'interrupted';
    if (task.lastStatus === 'ok') {
      const hasDuration = task.lastDurationMs !== null && task.lastDurationMs !== undefined;
      return hasDuration ? `ok ${task.lastDurationMs}ms` : 'ok';
    }
    return `error ${task.lastExitCode ?? 1}`;
  }

  getTaskIcon(task) {
    if (task.running) return new vscode.ThemeIcon('sync~spin');
    if (task.lastStatus === 'ok') {
      return new vscode.ThemeIcon('pass', new vscode.ThemeColor('testing.iconPassed'));
    }
    if (task.lastStatus === 'interrupted') {
      return new vscode.ThemeIcon('warning', new vscode.ThemeColor('problemsWarningIcon.foreground'));
    }
    if (task.lastStatus === 'error') {
      return new vscode.ThemeIcon('error', new vscode.ThemeColor('problemsErrorIcon.foreground'));
    }
    return new vscode.ThemeIcon('clock');
  }

  buildTaskTooltip(task) {
    const lines = [
      `task: ${task.name}`,
      `cadence: ${task.expression}`,
      `status: ${this.formatTaskStatus(task)}`,
      `last run: ${formatClock(task.lastRun)}`,
      `next run: ${formatClock(task.nextRun)}`
    ];
    if (task.lastError) {
      lines.push(`error: ${task.lastError}`);
    }
    return lines.join('\n');
  }
}

module.exports = { DframeworkRuntimeMonitorProvider };
