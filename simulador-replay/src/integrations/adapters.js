// Adaptadores MOCK de APIs externas. Nenhum socket é aberto e nenhum
// software real é contactado. Conexão é explícita; comandos antes dela falham.

export class MockAdapter {
  constructor({ id, label, destination, onCommand, commands }) {
    this.id = id;
    this.label = label;
    this.destination = destination;
    this.onCommand = onCommand;
    this.commands = Object.freeze(commands);
    this.connected = false;
    this.log = [];
    this.authorized = new Set();
  }

  connect(destination = this.destination) {
    this.destination = destination;
    this.connected = true;
    this.log.push({ kind: 'connect', destination });
    return true;
  }

  disconnect() {
    this.connected = false;
    this.log.push({ kind: 'disconnect' });
    return true;
  }

  authorize(command) {
    if (!this.commands.includes(command)) return false;
    this.authorized.add(command);
    return true;
  }

  send(command, args = {}) {
    if (!this.connected) return { ok: false, error: 'adaptador desconectado' };
    if (!this.commands.includes(command)) return { ok: false, error: 'comando não suportado' };
    if (this.authorized.size && !this.authorized.has(command)) {
      return { ok: false, error: 'comando não autorizado' };
    }
    const result = this.onCommand(command, args) || { ok: true };
    this.log.push({ kind: 'command', command, args: sanitize(args), ok: result.ok !== false });
    return result;
  }

  status() {
    return {
      id: this.id, label: this.label, connected: this.connected,
      destination: this.destination, commands: [...this.commands],
      authorized: [...this.authorized], log: this.log.slice(-10)
    };
  }
}

function sanitize(args) {
  const safe = {};
  for (const [key, value] of Object.entries(args)) {
    if (/senha|password|token|secret|key/i.test(key)) { safe[key] = '[redacted]'; continue; }
    safe[key] = typeof value === 'object' ? '[objeto]' : value;
  }
  return safe;
}

export class VmixMock extends MockAdapter {
  constructor(onCommand) {
    super({
      id: 'vmix-mock', label: 'vMix Replay API (MOCK)',
      destination: 'vmix://mock-local',
      onCommand,
      commands: [
        'GetInputs', 'PreviewInput', 'ActiveInput', 'StartReplay', 'StopReplay',
        'ReplayMarkIn', 'ReplayMarkOut', 'SetReplaySpeed', 'GetReplayEvents'
      ]
    });
  }
}

export class ObsMock extends MockAdapter {
  constructor(onCommand) {
    super({
      id: 'obs-mock', label: 'OBS WebSocket (MOCK)',
      destination: 'obs://mock-local',
      onCommand,
      commands: [
        'GetSceneList', 'SetCurrentScene', 'StartRecording', 'StopRecording',
        'StartStreaming', 'StopStreaming', 'GetReplayBufferStatus'
      ]
    });
  }
}
