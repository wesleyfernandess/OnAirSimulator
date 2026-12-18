// Banco de mensagens do dia do evento (issue #17): perguntas, pedidos e imprevistos que
// chegam durante o evento, com as respostas possíveis e a consequência de cada uma na
// satisfação do cliente e da equipe. O motor puro fica em src/engine/event-day.js.
//
// Fácil de aumentar: acrescente um objeto em EVENT_MESSAGES. Nada na UI conhece ids:
// tipo, quem fala e momento saem de EVENT_TYPES/EVENT_WHO/DAY_MOMENTS, e as opções são
// desenhadas a partir do próprio item.
//
// Campos de cada mensagem:
//  id        -> identificador estável (é a chave da resposta no save)
//  type      -> id de EVENT_TYPES: 'pergunta' | 'pedido' | 'imprevisto'
//  from      -> id de EVENT_WHO: 'cliente' | 'equipe'
//  moment    -> id de DAY_MOMENTS (contexto do dia; ainda sem relógio)
//  message   -> texto da mensagem
//  deadline  -> combinado/prazo que a resposta deve respeitar (texto)
//  options   -> [{ id, label, effect: { client, crew }, result }]
//               effect soma pontos na satisfação (0 a 100) e result explica o que aconteceu.
//
// Idiomas (docs/contratos/i18n.md): todo texto visível é { pt, en, es } e a UI lê com tx().
// A satisfação começa em 50 para cada lado: uma resposta boa sobe, uma ruim desce.

export const EVENT_CONTRACT = 'onair.event.bank/1';

// Momentos do dia (contexto das mensagens). O relógio comprimido da #17 entra depois,
// em cima desta mesma ordem.
export const DAY_MOMENTS = [
  { id: 'montagem', label: { pt: 'Montagem', en: 'Setup', es: 'Montaje' } },
  { id: 'almoco', label: { pt: 'Almoço', en: 'Lunch', es: 'Almuerzo' } },
  { id: 'ensaio', label: { pt: 'Ensaio', en: 'Rehearsal', es: 'Ensayo' } },
  { id: 'evento', label: { pt: 'Evento', en: 'Event', es: 'Evento' } },
  { id: 'desmontagem', label: { pt: 'Desmontagem', en: 'Teardown', es: 'Desmontaje' } }
];

export const EVENT_TYPES = {
  pergunta: { label: { pt: 'Pergunta', en: 'Question', es: 'Pregunta' } },
  pedido: { label: { pt: 'Pedido', en: 'Request', es: 'Pedido' } },
  imprevisto: { label: { pt: 'Imprevisto', en: 'Unexpected', es: 'Imprevisto' } }
};

export const EVENT_WHO = {
  cliente: { label: { pt: 'Cliente', en: 'Client', es: 'Cliente' } },
  equipe: { label: { pt: 'Equipe', en: 'Crew', es: 'Equipo' } }
};

export const EVENT_MESSAGES = [
  {
    id: 'almoco',
    type: 'pergunta',
    from: 'equipe',
    moment: 'montagem',
    message: {
      pt: 'O operador de câmera perguntou que horas é o almoço.',
      en: 'The camera operator asked what time lunch is.',
      es: 'El operador de cámara preguntó a qué hora es el almuerzo.'
    },
    deadline: {
      pt: 'Antes da montagem fechar',
      en: 'Before setup wraps up',
      es: 'Antes de que termine el montaje'
    },
    options: [
      {
        id: 'combinado',
        label: { pt: '12h, como combinado', en: '12 sharp, as agreed', es: '12 en punto, como acordado' },
        effect: { client: 0, crew: 6 },
        result: {
          pt: 'A equipe almoçou junto e voltou inteira para o ensaio.',
          en: 'The crew had lunch together and came back ready for the rehearsal.',
          es: 'El equipo almorzó junto y volvió completo para el ensayo.'
        }
      },
      {
        id: 'depois',
        label: { pt: 'Só depois de fechar a bancada', en: 'Only after the bench is done', es: 'Solo cuando termine la mesa' },
        effect: { client: 2, crew: -4 },
        result: {
          pt: 'A montagem rendeu, mas a equipe almoçou tarde e cansada.',
          en: 'Setup moved faster, but the crew ate late and tired.',
          es: 'El montaje avanzó, pero el equipo almorzó tarde y cansado.'
        }
      },
      {
        id: 'agora',
        label: { pt: 'Parar tudo agora', en: 'Stop everything now', es: 'Parar todo ahora' },
        effect: { client: -5, crew: 2 },
        result: {
          pt: 'A equipe comeu no horário, e a montagem atrasou.',
          en: 'The crew ate on time, and setup fell behind.',
          es: 'El equipo comió a tiempo, y el montaje se atrasó.'
        }
      }
    ]
  },
  {
    id: 'ensaio',
    type: 'pergunta',
    from: 'cliente',
    moment: 'ensaio',
    message: {
      pt: 'O cliente perguntou que horas fica pronto para o ensaio.',
      en: 'The client asked what time it will be ready for the rehearsal.',
      es: 'El cliente preguntó a qué hora va a estar listo para el ensayo.'
    },
    deadline: {
      pt: 'Antes do ensaio começar',
      en: 'Before the rehearsal starts',
      es: 'Antes de que empiece el ensayo'
    },
    options: [
      {
        id: 'horario',
        label: { pt: '14h, no horário', en: '2 pm, on time', es: '14 h, a tiempo' },
        effect: { client: 6, crew: 1 },
        result: {
          pt: 'O ensaio começou no combinado e o cliente viu tudo funcionando.',
          en: 'The rehearsal started on time and the client saw everything working.',
          es: 'El ensayo empezó a la hora acordada y el cliente vio todo funcionando.'
        }
      },
      {
        id: 'atraso',
        label: { pt: 'Avisar 30 min de atraso', en: 'Warn about a 30-minute delay', es: 'Avisar 30 min de atraso' },
        effect: { client: -4, crew: 0 },
        result: {
          pt: 'O cliente esperou, mas foi avisado e acompanhou a montagem.',
          en: 'The client waited, but was warned and watched the setup.',
          es: 'El cliente esperó, pero fue avisado y siguió el montaje.'
        }
      },
      {
        id: 'sem-ensaio',
        label: { pt: 'Só na hora do evento', en: 'Only at show time', es: 'Solo a la hora del evento' },
        effect: { client: -8, crew: 2 },
        result: {
          pt: 'A equipe descansou; o cliente ficou sem ensaio e reclamou.',
          en: 'The crew rested; the client got no rehearsal and complained.',
          es: 'El equipo descansó; el cliente se quedó sin ensayo y se quejó.'
        }
      }
    ]
  },
  {
    id: 'tv-retorno',
    type: 'pedido',
    from: 'cliente',
    moment: 'evento',
    message: {
      pt: 'O cliente pediu mais uma TV de retorno no palco.',
      en: 'The client asked for one more confidence monitor on stage.',
      es: 'El cliente pidió una TV de retorno más en el escenario.'
    },
    deadline: {
      pt: 'Até a abertura do evento',
      en: 'By the event opening',
      es: 'Hasta la apertura del evento'
    },
    options: [
      {
        id: 'atende',
        label: { pt: 'Atender no prazo', en: 'Deliver on time', es: 'Atender a tiempo' },
        effect: { client: 8, crew: -3 },
        result: {
          pt: 'A TV entrou no prazo e a equipe correu para deixar tudo ligado.',
          en: 'The monitor went in on time and the crew rushed to get it all connected.',
          es: 'La TV entró a tiempo y el equipo corrió para dejar todo conectado.'
        }
      },
      {
        id: 'aditivo',
        label: { pt: 'Cobrar aditivo', en: 'Charge an add-on', es: 'Cobrar un adicional' },
        effect: { client: 1, crew: 3 },
        result: {
          pt: 'O cliente aceitou pagar a mais; a equipe recebeu pela hora extra.',
          en: 'The client agreed to pay extra; the crew got paid for the overtime.',
          es: 'El cliente aceptó pagar más; el equipo cobró por la hora extra.'
        }
      },
      {
        id: 'nao-tem',
        label: { pt: 'Dizer que não dá', en: 'Say it can’t be done', es: 'Decir que no se puede' },
        effect: { client: -8, crew: 0 },
        result: {
          pt: 'O cliente ficou sem o retorno e reclamou no encerramento.',
          en: 'The client went without the monitor and complained at the wrap-up.',
          es: 'El cliente se quedó sin el retorno y se quejó en el cierre.'
        }
      }
    ]
  },
  {
    id: 'convidado',
    type: 'pedido',
    from: 'cliente',
    moment: 'evento',
    message: {
      pt: 'Vai vir mais um convidado: tem mais um microfone?',
      en: 'One more guest is coming: is there another microphone?',
      es: 'Va a venir un invitado más: ¿hay otro micrófono?'
    },
    deadline: {
      pt: 'Antes do convidado entrar',
      en: 'Before the guest walks in',
      es: 'Antes de que entre el invitado'
    },
    options: [
      {
        id: 'tem',
        label: { pt: 'Tem, pode vir', en: 'Yes, bring them in', es: 'Sí, que venga' },
        effect: { client: 7, crew: -2 },
        result: {
          pt: 'O convidado entrou com microfone e a equipe se virou no encaixe.',
          en: 'The guest came in with a mic and the crew improvised the hookup.',
          es: 'El invitado entró con micrófono y el equipo se arregló en la conexión.'
        }
      },
      {
        id: 'improvisa',
        label: { pt: 'Improvisar com o microfone de mão', en: 'Make do with a handheld mic', es: 'Improvisar con el micrófono de mano' },
        effect: { client: 3, crew: -1 },
        result: {
          pt: 'Deu para o convidado falar, mas com um microfone só na mão.',
          en: 'The guest could speak, but only on a handheld mic.',
          es: 'El invitado pudo hablar, pero solo con un micrófono de mano.'
        }
      },
      {
        id: 'nao-tem',
        label: { pt: 'Não tem', en: 'There isn’t one', es: 'No hay' },
        effect: { client: -7, crew: 0 },
        result: {
          pt: 'O convidado dividiu o microfone e o cliente percebeu.',
          en: 'The guest shared a mic and the client noticed.',
          es: 'El invitado compartió el micrófono y el cliente lo notó.'
        }
      }
    ]
  },
  {
    id: 'pilha',
    type: 'imprevisto',
    from: 'equipe',
    moment: 'evento',
    message: {
      pt: 'A pilha do microfone sem fio está acabando.',
      en: 'The wireless microphone battery is running out.',
      es: 'La pila del micrófono inalámbrico se está agotando.'
    },
    deadline: {
      pt: 'Antes do próximo bloco',
      en: 'Before the next segment',
      es: 'Antes del próximo bloque'
    },
    options: [
      {
        id: 'troca',
        label: { pt: 'Trocar pela reserva', en: 'Swap in the spare', es: 'Cambiar por la de repuesto' },
        effect: { client: 3, crew: 6 },
        result: {
          pt: 'A troca foi rápida e ninguém percebeu no ar.',
          en: 'The swap was quick and nobody noticed on air.',
          es: 'El cambio fue rápido y nadie lo notó al aire.'
        }
      },
      {
        id: 'segura',
        label: { pt: 'Segurar até o intervalo', en: 'Make it last until the break', es: 'Aguantar hasta el intervalo' },
        effect: { client: -4, crew: -3 },
        result: {
          pt: 'O microfone falhou no meio de uma fala.',
          en: 'The mic failed in the middle of a line.',
          es: 'El micrófono falló en medio de una frase.'
        }
      },
      {
        id: 'ignora',
        label: { pt: 'Ignorar', en: 'Ignore it', es: 'Ignorarlo' },
        effect: { client: -8, crew: -6 },
        result: {
          pt: 'O sem fio morreu no ar e a equipe teve que correr.',
          en: 'The wireless died on air and the crew had to scramble.',
          es: 'El inalámbrico murió al aire y el equipo tuvo que correr.'
        }
      }
    ]
  },
  {
    id: 'internet',
    type: 'imprevisto',
    from: 'equipe',
    moment: 'evento',
    message: {
      pt: 'A internet do local oscilou.',
      en: 'The venue internet wobbled.',
      es: 'La internet del lugar osciló.'
    },
    deadline: {
      pt: 'Enquanto a transmissão está no ar',
      en: 'While the stream is live',
      es: 'Mientras la transmisión está al aire'
    },
    options: [
      {
        id: 'backup',
        label: { pt: 'Entrar com o 4G de backup', en: 'Switch to the 4G backup', es: 'Entrar con el 4G de respaldo' },
        effect: { client: 5, crew: 6 },
        result: {
          pt: 'A transmissão nem caiu: o backup assumiu.',
          en: 'The stream never dropped: the backup took over.',
          es: 'La transmisión ni se cayó: el respaldo tomó el control.'
        }
      },
      {
        id: 'reinicia',
        label: { pt: 'Reiniciar o roteador', en: 'Reboot the router', es: 'Reiniciar el router' },
        effect: { client: -3, crew: -2 },
        result: {
          pt: 'Voltou, mas a live oscilou na tela.',
          en: 'It came back, but the stream wobbled on screen.',
          es: 'Volvió, pero la transmisión osciló en pantalla.'
        }
      },
      {
        id: 'espera',
        label: { pt: 'Esperar voltar sozinha', en: 'Wait for it to come back', es: 'Esperar a que vuelva sola' },
        effect: { client: -6, crew: -6 },
        result: {
          pt: 'A live caiu por um minuto inteiro.',
          en: 'The stream was down for a full minute.',
          es: 'La transmisión se cayó un minuto entero.'
        }
      }
    ]
  }
];

export default { EVENT_CONTRACT, DAY_MOMENTS, EVENT_TYPES, EVENT_WHO, EVENT_MESSAGES };
