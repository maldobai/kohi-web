import { Component, ElementRef, HostListener, InjectionToken, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideDynamicIcon } from '@lucide/angular';
import { formatCountdown as clockText, totalSeconds as duration, parseDuration, formatDuration as short } from './domain/time';
import { hourLight } from './domain/environment';
import { project, remaining, transition } from './domain/timer';
import type { Catalog, Command, Routine, Step } from './domain/models';
import { decode, defaults, modes, themes, validRoutine, type Library, type Settings } from './domain/library';
import { youtubeUrl } from './domain/youtube';
import { icons } from './icons';
import { Sound } from './sound';

const storageKey = 'kohi.web.v1';
export const CATALOG = new InjectionToken<Catalog>('catalog');
const headings = {
  environment:'Environment', music:'Study music', task:'Focus task', duration:'Step duration',
  schedule:'Session plan', routines:'Routines', edit:'Edit routine', settings:'Settings',
  history:'History', switch:'Switch routines?'
};
type Panel = keyof typeof headings;

@Component({selector: 'kohi-app', templateUrl: './app.html', imports: [FormsModule, LucideDynamicIcon]})
export class App implements OnDestroy {
  readonly catalog = inject(CATALOG);
  readonly icons = icons;
  readonly modes = modes;
  readonly themes = themes;
  readonly short = short;
  readonly duration = duration;
  readonly format = clockText;
  readonly youtubeUrl = youtubeUrl;
  readonly sound = new Sound();
  readonly clockTime = new Intl.DateTimeFormat(undefined, {hour:'numeric', minute:'2-digit'});
  readonly dayLabel = new Intl.DateTimeFormat(undefined, {month:'short',day:'numeric'});
  readonly now = signal(Date.now());
  readonly library = signal<Library>(defaults(this.catalog));
  readonly clock = computed(() => this.library().clock);
  readonly config = computed(() => this.library().settings);
  readonly routine = computed(() => this.clock().routine);
  readonly routines = computed(() => [...this.catalog.routines, ...this.library().custom]);
  readonly steps = computed(() => this.routine().steps);
  readonly step = computed(() => this.steps()[this.clock().index]);
  readonly next = computed(() => this.steps()[this.clock().index + 1] ?? (this.routine().repeat ? this.steps()[0] : null));
  readonly running = computed(() => this.clock().status === 'running');
  readonly finished = computed(() => this.clock().status === 'finished');
  readonly left = computed(() => Math.ceil(remaining(this.clock(), this.now()) / 1000));
  readonly progress = computed(() => 1 - this.left() / this.step().seconds);
  readonly times = computed(() => project(this.clock(), this.now()));
  readonly label = computed(() => this.finished() ? 'Routine complete' :
    this.clock().status === 'paused' ? 'Paused' : this.step().name);
  readonly count = computed(() => this.steps().filter(s => s.kind === 'focus').length);
  readonly position = computed(() => this.steps().slice(0,this.clock().index + 1).filter(s => s.kind === 'focus').length);
  readonly action = computed(() => this.running() ? 'Pause' : this.finished() ? 'Start again'
    : this.clock().status === 'paused' ? 'Resume' : 'Start ' + this.step().kind);
  readonly light = computed(() => this.config().lighting === 'auto' ?
    hourLight(this.catalog.periods, new Date(this.now()).getHours()) : this.config().lighting);
  readonly scene = computed(() => this.catalog.scenes.find(x => x.id === this.config().scene)!);
  readonly music = computed(() => this.catalog.tracks.find(t => t.id === this.config().music));
  readonly history = computed(() => this.library().history);
  readonly day = computed(() => new Date(this.now()).setHours(0,0,0,0));
  readonly today = computed(() => {
    const list = this.history().filter(x => x.kind === 'focus' && x.ended >= this.day());
    const seconds = list.reduce((sum, x) => sum + x.active, 0);
    return {seconds, completed:list.filter(x => x.outcome === 'completed').length,
      goal: Math.min(100, seconds / (this.config().goal * 60) * 100)};
  });
  readonly week = computed(() => {
    const d = new Date(this.day());
    d.setDate(d.getDate() - 6);
    return Array.from({length:7}, () => {
      const start = d.getTime();
      const name = d.toLocaleDateString(undefined, {weekday:'short'});
      d.setDate(d.getDate()+1);
      const seconds = this.history().filter(x => x.kind === 'focus' && x.ended >= start && x.ended < d.getTime())
        .reduce((a,x) => a + x.active, 0);
      return {name, seconds, percent: Math.min(100, seconds / (this.config().goal * 60) * 100)};
    });
  });
  @ViewChild('popup', {static: true}) popup!: ElementRef<HTMLDialogElement>;
  panel: Panel | null = null;
  readonly panelNames = headings;
  compact = false;
  full = !!document.fullscreenElement;
  canExpand = !!document.fullscreenEnabled;
  storageIssue = false;
  mutedTab = false;
  input = '';
  videoInput = '';
  minutes = 120;
  draft!: Routine;
  draftTimes: string[] = [];
  pending!: Routine;
  errors = '';
  historyLimit = 50;
  raindrops = Array.from({length:100}, (_, i) => ({
    x: (i*67.478)%100, delay: -(i*0.763)%4, speed: 0.8+(i*0.487)%1.2, opacity:0.08+(i*0.97)%0.28
  }));
  private ticker: number;
  constructor() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) this.library.set(decode(raw,this.catalog));
    } catch { this.storageIssue = true; }
    this.tick();
    this.sync();
    this.ticker = window.setInterval(() => this.tick(), 250);
  }
  ngOnDestroy() { clearInterval(this.ticker); this.sound.destroy(); }
  private save(data: Library) {
    this.library.set(data);
    if (this.storageIssue) return;
    try { localStorage.setItem(storageKey, JSON.stringify(data)); }
    catch { this.storageIssue = true; }
  }
  private tick() {
    const now = Date.now();
    if (this.running() && this.clock().deadline! <= now) this.send('tick');
    if (this.running() || Math.floor(now / 1000) !== Math.floor(this.now() / 1000)) this.now.set(now);
    const title = this.clock().status === 'ready' ? 'Kōhī · Focus timer' : clockText(this.left()) + ' · ' + this.label() + ' · Kōhī';
    if (document.title !== title) document.title = title;
  }
  @HostListener('document:visibilitychange') @HostListener('window:pageshow')
  wake() { this.tick(); }
  @HostListener('window:storage', ['$event'])
  storage(event: StorageEvent) {
    if (event.key !== storageKey || !event.newValue) return;
    try {
      this.library.set(decode(event.newValue,this.catalog));
      this.mutedTab = true;
      this.sound.pause();
      this.tick();
    } catch { this.storageIssue = true; }
  }
  @HostListener('document:fullscreenchange')
  resized() { this.full = !!document.fullscreenElement; }
  @HostListener('document:keydown',['$event'])
  key(event: KeyboardEvent) {
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || this.panel) return;
    if (event.key === 'Escape') this.compact = false;
    if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault(); this.send('toggle');
    }
  }
  async fullscreen() {
    try {
      if (this.full) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { this.canExpand = false; }
  }
  send(command: Command) {
    const time = Date.now();
    this.now.set(time);
    if (command !== 'tick') { this.sound.unlock(); this.mutedTab = false; }
    const {clock, entry} = transition(this.clock(), command, time);
    const history = entry ? [entry,...this.history()].slice(0,5000) : this.history();
    this.save({...this.library(), clock, history});
    if (!this.mutedTab && entry?.outcome === 'completed' && this.config().chime) this.sound.chime();
    this.sync();
  }
  sync() {
    if (!this.mutedTab) this.sound.sync(this.clock(), this.config(), this.catalog);
  }
  settings(patch: Partial<Settings>) {
    this.save({...this.library(), settings: {...this.config(), ...patch}});
    if (['rain','music','volume','rainVolume'].some(x => x in patch)) {
      this.mutedTab = false;
      this.sync();
    }
  }
  enableAudio() { this.sound.unlock(); this.mutedTab = false; this.sync(); }
  sceneUrl(id: string, light = this.light()) { return 'media/' + id + '_' + light + '.webp'; }
  open(panel: Panel) {
    this.errors = '';
    this.panel = panel;
    if (panel === 'duration') this.input = clockText(this.step().seconds);
    if (panel === 'task') this.input = this.clock().task;
    if (panel === 'settings') this.minutes = this.config().goal;
    if (panel === 'music') this.videoInput = this.config().youtube;
    const modal = this.popup.nativeElement;
    if (!modal.open) modal.showModal();
    requestAnimationFrame(() => {
      modal.scrollTop = 0;
      const field = modal.querySelector<HTMLInputElement>('[data-focus]');
      if (field) { field.focus(); field.select(); }
      else modal.querySelector<HTMLButtonElement>('.close')?.focus({preventScroll:true});
      if (panel === 'schedule') modal.querySelector('.active-step')?.scrollIntoView({block:'nearest'});
    });
  }
  close() { this.panel = null; this.popup.nativeElement.close(); }
  chooseStep(i: number, current: boolean) {
    if (current) this.open('duration');
    else { this.send({jump:i}); this.close(); }
  }
  changeText() {
    if (this.panel === 'task') {
      this.save({...this.library(), clock: {...this.clock(), task:this.input.trim().slice(0,180)}});
    } else {
      const seconds = parseDuration(this.input);
      if (!seconds || seconds <= this.step().seconds - remaining(this.clock(),Date.now()) / 1000) {
        this.errors = 'Choose a time longer than the elapsed time, up to 24 hours.'; return;
      }
      this.send({seconds});
    }
    this.close();
  }
  saveGoal() {
    if (!Number.isInteger(this.minutes) || this.minutes < 1 || this.minutes > 1440) {
      this.errors = 'Choose a daily goal from 1 to 1,440 minutes.'; return;
    }
    this.settings({goal:this.minutes}); this.close();
  }
  select(r: Routine) {
    this.pending = r;
    if (this.running() || this.clock().status === 'paused') this.open('switch');
    else this.confirmRoutine();
  }
  confirmRoutine() { this.send({routine:this.pending}); this.close(); }
  edit(r?: Routine) {
    this.draft = r ? structuredClone(r) : {
      id:'', name:'', autoFocus:false, autoBreak:true, repeat:false,
      steps:[{kind:'focus',name:'Focus',seconds:1500},{kind:'break',name:'Break',seconds:300}]
    };
    if (r && !this.library().custom.some(item => item.id === r.id)) {
      this.draft.id = ''; this.draft.name = r.name + ' copy';
    }
    this.draftTimes = this.draft.steps.map(s => clockText(s.seconds));
    this.open('edit');
  }
  add(kind: Step['kind']) {
    if (this.draft.steps.length >= 64) return;
    this.draft.steps.push({kind, name:kind === 'focus' ? 'Focus' : 'Break',seconds: kind === 'focus' ? 1500 : 300});
    this.draftTimes.push(kind === 'focus' ? '25:00' : '05:00');
  }
  move(index: number, direction: number) {
    const target = index + direction;
    const steps = this.draft.steps;
    [steps[index],steps[target]] = [steps[target],steps[index]];
    const times = this.draftTimes;
    [times[index],times[target]] = [times[target],times[index]];
  }
  saveRoutine() {
    const r = structuredClone(this.draft);
    r.name = r.name.trim();
    r.id ||= crypto.randomUUID();
    r.steps.forEach((s,i) => {s.name = s.name.trim(); s.seconds = parseDuration(this.draftTimes[i]) ?? 0;});
    if (!validRoutine(r)) {
      this.errors = 'Name each step, include a focus block and use durations from 1 second to 24 hours.'; return;
    }
    const custom = this.library().custom.filter(item => item.id !== r.id);
    this.save({...this.library(),custom: [...custom,r]});
    this.select(r);
  }
  removeRoutine(id: string) {
    if (!confirm('Delete this custom routine? Your history will be kept.')) return;
    this.save({...this.library(),custom:this.library().custom.filter(r => r.id !== id)});
  }
  time(timestamp: number) {
    const prefix = new Date(timestamp).toDateString() !== new Date(this.now()).toDateString()
      ? this.dayLabel.format(timestamp) + ' ' : '';
    return prefix + this.clockTime.format(timestamp);
  }
  exportHistory() {
    const blob = new Blob([JSON.stringify(this.history(),null,2)], {type:'application/json'});
    const link = document.createElement('a');
    link.download = 'kohi-history.json'; link.href = URL.createObjectURL(blob); link.click();
    setTimeout(() => URL.revokeObjectURL(link.href),1000);
  }
}
