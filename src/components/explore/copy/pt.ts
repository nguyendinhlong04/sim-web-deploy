import type { ExploreCopy } from './types';

// Bản tiếng Bồ Đào Nha (Brazil, 23/12/2026) — viết từ bản tiếng Việt chủ dự án đã duyệt, chờ người bản ngữ rà. Tên bộ phận theo Hướng dẫn sử dụng.
export const pt: ExploreCopy = {
  scenes: {
    'l13-hero': {
      title: '5G para a casa toda. É só ligar na tomada.',
      body: 'O Speed Wi‑Fi HOME 5G L13 leva internet 5G para a sua casa com um único SIM. Sem passar cabos, sem furar paredes, sem esperar o técnico.',
    },
    'l13-plug': {
      title: 'Luz verde, tudo pronto',
      body: 'Ligue na tomada, espere a luz STATUS ficar verde e conecte-se ao WiFi. A instalação é só isso.',
    },
    'l13-5g': {
      title: 'Velocidade 5G de até 4,2 Gbps',
      body: 'Na rede 5G da au, o download chega a 4,2 Gbps e o upload, a 286 Mbps. Rápido o bastante para a família toda ver filmes, estudar online e fazer videochamadas com quem está longe, tudo ao mesmo tempo.',
    },
    'l13-signal': {
      title: 'No lugar certo, o sinal mais forte',
      body: 'Coloque o aparelho mais perto da janela. Luz SIGNAL verde é sinal de um bom lugar. O app ZTELink JP também ajuda a encontrar o ponto da casa com a melhor recepção.',
    },
    'l13-lan': {
      title: 'LAN de 2,5 Gbps para o que pede velocidade',
      body: 'Ligue o computador, a TV ou o videogame direto no cabo. A segunda porta chega a 1 Gbps, e as duas funcionam ao mesmo tempo.',
    },
    'l13-size': {
      title: 'Só 10 × 10 cm de espaço',
      body: 'São 20,7 cm de altura, 635 g e um branco discreto que combina com qualquer canto da casa. Na mudança, é só levar e ligar de novo na tomada.',
    },
    'l13-close': { title: 'Praticidade em cada detalhe' },
    'l13-32': {
      title: '32 dispositivos no WiFi ao mesmo tempo',
      body: 'O WiFi 6 tem cerca de 1,4 vez a velocidade do WiFi 5 e cobre as faixas de 2,4 GHz e 5 GHz. Celulares, notebooks, TVs e câmeras da casa toda na mesma rede.',
    },
    'l13-month': {
      title: 'Dados ilimitados em alta velocidade',
      body: 'Filmes a noite toda, aulas o dia inteiro, câmeras ligadas a semana toda. No fim do mês, a mesma tranquilidade do primeiro dia.',
    },
    'l13-trial': {
      title: '3 dias de teste grátis',
      days: [
        {
          name: 'Dia 1',
          text: 'Ligue na tomada, conecte-se ao WiFi e sinta a velocidade do 5G na sua casa.',
        },
        { name: 'Dia 2', text: 'A família toda vê filmes, estuda e joga na mesma rede.' },
        {
          name: 'Dia 3',
          text: 'Gostou? Fique com ele. Se não, a SKY MOBILE devolve 100% do valor do aparelho.',
        },
      ],
    },
    'l13-care': {
      title: 'Garantia de 12 meses',
      body: 'Se der defeito no primeiro mês, trocamos o aparelho por outro. Precisa de ajuda? Mande mensagem no chat deste site: a equipe SKY MOBILE responde em português.',
    },
    'l13-price': { title: '' },
    'dock-hero': {
      title: 'O WiFi da casa toda, no seu bolso',
      body: 'Na base, o Speed Wi‑Fi DOCK 5G 01 é o WiFi da família. Fora dela, é o WiFi que vai com você. Um só aparelho, em casa e na rua.',
    },
    'dock-lift': {
      title: 'Só 198 g e 15,4 mm de espessura',
      body: 'Do tamanho de um celular, cabe no bolso e na bolsa. Tirou da base, está pronto para sair.',
    },
    'dock-close': { title: 'Praticidade em cada detalhe' },
    'dock-qr': {
      title: 'Leu o QR code, conectou',
      body: 'Abra o QR code na tela do aparelho e aponte a câmera do celular. Amigos e colegas entram no WiFi com uma única leitura.',
    },
    'dock-5g': {
      title: 'Leve o 5G com você: até 3,5 Gbps',
      body: 'Na rede 5G da au, o download chega a 3,5 Gbps e o upload, a 286 Mbps. Trabalhar no café, ver vídeos no trem, fazer videochamadas com a família: tudo na mesma conexão rápida.',
    },
    'dock-48': {
      title: '48 dispositivos no WiFi ao mesmo tempo',
      body: 'O WiFi 6 atende 20 dispositivos em 2,4 GHz e 28 em 5 GHz. O grupo todo divide um só DOCK, e todo mundo fica conectado.',
    },
    'dock-day': {
      title: 'Uma carga, 9 horas seguidas',
      body: 'A bateria de 5.400 mAh acompanha você o dia de trabalho inteiro. Dados em alta velocidade sem limite: use à vontade.',
    },
    'dock-home': {
      title: 'Colocou na base, já carrega',
      body: 'A base carrega o aparelho e o mantém firme, em pé, e a tela vira um relógio de mesa. A carga completa pode levar só cerca de 2 horas e 20 minutos. A porta LAN de 1 Gbps, atrás, é para o seu computador.',
    },
    'dock-trial': {
      title: '3 dias de teste grátis',
      days: [
        { name: 'Dia 1', text: 'Coloque na base e use o 5G com a família toda.' },
        { name: 'Dia 2', text: 'Leve para o trabalho e divida com a equipe.' },
        {
          name: 'Dia 3',
          text: 'Use no caminho e no seu café preferido. Gostou? Fique com ele. Se não, a SKY MOBILE devolve 100% do valor do aparelho.',
        },
      ],
    },
    'dock-care': {
      title: 'Garantia de 12 meses',
      body: 'Se der defeito no primeiro mês, trocamos o aparelho por outro. Precisa de ajuda? Mande mensagem no chat deste site: a equipe SKY MOBILE responde em português.',
    },
    'dock-price': { title: '' },
  },
  parts: {
    l13: [
      {
        name: 'Luzes',
        text: 'As três luzes da frente mostram o sinal, o modo de rede e a conexão. Luz STATUS verde: você está online.',
      },
      {
        name: 'Botão WPS',
        text: 'Segure por 3 segundos para copiar o nome e a senha do WiFi de um roteador antigo com WPS. Os dispositivos da casa entram sozinhos, sem digitar nada.',
      },
      {
        name: 'Portas LAN',
        text: 'Uma porta de 2,5 Gbps e outra de 1 Gbps, para uma conexão estável por cabo.',
      },
      {
        name: 'Toque NFC',
        text: 'Encoste um celular Android no símbolo em cima do aparelho e entre no WiFi, sem digitar a senha.',
      },
      { name: 'Entrada do SIM', text: 'O nano SIM fica atrás da tampa, na parte de baixo do aparelho.' },
    ],
    dock: [
      {
        name: 'Tela',
        text: 'A tela sensível ao toque de 2,4 polegadas mostra o sinal, a bateria, quantos dispositivos estão conectados e o QR code para entrar no WiFi.',
      },
      {
        name: 'Botão liga/desliga',
        text: 'Um toque leve acende a tela. Segure por cerca de 3 segundos para abrir o menu de energia.',
      },
      {
        name: 'Porta USB‑C',
        text: 'Na rua, carregue direto com um cabo USB‑C, sem precisar levar a base.',
      },
      { name: 'Bandeja do SIM', text: 'Usa nano SIM e abre fácil com o pino que vem na caixa.' },
    ],
  },
  partsLabel: 'Escolha uma parte para ver de perto',
  turnHint: 'Arraste para o lado para girar',
  stageLabel: 'Modelo 3D, arraste para o lado para girar',
  scrollHint: 'Deslize para cima para conhecer',
  noStage: 'Este celular ainda não mostra o modelo 3D. A apresentação abaixo pode ser lida normalmente.',
  tags: {
    tall: '20,7 cm',
    wide: '10 cm',
    deep: '10 cm',
    day: 'Dia {n}',
    dayHour: 'Dia {n}, {h}:00',
    month: 'Mês {n}',
    hours: 'Em uso: {n} h',
    charge: 'Carregando {n}%',
    connected: 'Conectado',
    connecting: 'Conectando',
    signalGood: 'Sinal forte',
    signalSearch: 'Buscando sinal',
    dockGood: '5G, sinal cheio',
    dockSearch: 'Buscando sinal',
  },
  phone: {
    scan: 'Entrar no WiFi do DOCK',
    joined: 'WiFi conectado',
    mom: 'Mãe',
    input: 'Escreva sua mensagem',
    chatL13: [
      ['Como conecto a TV', 'no WiFi?'],
      ['É só escolher a rede', 'L13 na TV'],
      ['Deu certo,', 'valeu!'],
    ],
    chatDock: [
      ['Posso levar o DOCK', 'para Osaka?'],
      ['Pode sim! É só ligar', 'e já tem internet'],
      ['Que prático,', 'valeu!'],
    ],
  },
  price: {
    withFirst: 'Comece com {first}',
    whole: '{n} meses completos por {price}',
    plain: 'Escolha como pagar',
    keep: ['Dados ilimitados em alta velocidade', '3 dias de teste grátis', 'Garantia de 12 meses'],
  },
};
