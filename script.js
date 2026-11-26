
// ========================================
// 🌱 ECOMUNDO - SISTEMA DE VIDA E EVOLUÇÃO
// ========================================

const canvas = document.getElementById("mundo");
const ctx = canvas.getContext("2d");
const grafico = document.getElementById("grafico");
const gtx = grafico.getContext("2d");

const $ = id => document.getElementById(id);

let criaturas = [];
let comidas = [];
let obstaculos = [];

let rodando = false;
let intervalo = null;
let tick = 0;

let nascimentos = 0;
let mortes = 0;
let geracao = 1;
let historico = [];

let selecionada = null;
let modo = "observar";


let familias = {};
let proximaFamilia = 1;

let clima = "☀️";
let climaAtual = "Sol";
let contadorClima = 0;

let disputas = 0;
let alimentosInfectados = 0;

// ========================================
// 🧬 CRIAÇÃO DAS CARACTERÍSTICAS GENÉTICAS
// ========================================

function variar(valor, porcentagem = 0.12, minimo = 0.1, maximo = 100) {
  const novo = valor * (1 + (Math.random() * 2 - 1) * porcentagem);
  return Math.max(minimo, Math.min(maximo, novo));
}

function criarCriatura(pai = null) {
    

  const genes = pai ? {
    resistencia: pai
  ? variar(pai.resistencia, 0.18, 0, 1)
  : Math.random() * 0.5,
  

forca: pai
  ? variar(pai.forca, 0.15, 1, 10)
  : 2 + Math.random() * 5,
    velocidade: variar(pai.velocidade, 0.18, 0.6, 3.5),
    visao: variar(pai.visao, 0.20, 45, 220),
    tamanho: variar(pai.tamanho, 0.15, 6, 17),
    metabolismo: variar(pai.metabolismo, 0.15, 0.05, 0.35),
    cor: (pai.cor + Math.floor(Math.random() * 31) - 15 + 360) % 360,
    forma: Math.random() < 0.12
    
      ? Math.floor(Math.random() * 3)
      : pai.forma
  } : {
    velocidade: 0.8 + Math.random() * 2,
    visao: 65 + Math.random() * 100,
    tamanho: 7 + Math.random() * 8,
    metabolismo: 0.07 + Math.random() * 0.12,
    cor: Math.floor(Math.random() * 360),
    forma: Math.floor(Math.random() * 3)
  };

  return {
    id: Math.random().toString(36).slice(2, 9),

    x: pai ? pai.x + (Math.random() - 0.5) * 40
      : 20 + Math.random() * (canvas.width - 40),

    y: pai ? pai.y + (Math.random() - 0.5) * 40
      : 20 + Math.random() * (canvas.height - 40),

    energia: pai ? 65 : 90 + Math.random() * 30,

    velocidade: genes.velocidade,
    visao: genes.visao,
    tamanho: genes.tamanho,
    metabolismo: genes.metabolismo,
    cor: genes.cor,
    forma: genes.forma,

    geracao: pai ? pai.geracao + 1 : 1,

    direcao: Math.random() * Math.PI * 2,
    movimento: Math.random() * 10,

    cooldown: 0,
    comidas: 0
  };
}

// ========================================
// 🌳 CRIAÇÃO DO AMBIENTE
// ========================================


function criarComida(quantidade) {
  comidas = [];

  for (let i = 0; i < quantidade; i++) {
    const infectada = Math.random() < 0.15;

    comidas.push({
      x: 15 + Math.random() * (canvas.width - 30),
      y: 15 + Math.random() * (canvas.height - 30),
      infectada: infectada
    });
  }
}


function criarObstaculos(quantidade) {
  obstaculos = [];

  for (let i = 0; i < quantidade; i++) {
    obstaculos.push({
      x: 25 + Math.random() * (canvas.width - 50),
      y: 25 + Math.random() * (canvas.height - 50),
      tamanho: 13 + Math.random() * 12
    });
  }
}

function iniciarMundo() {
  parar();

  familias = {};
proximaFamilia = 1;
contadorClima = 0;
climaAtual = "Sol";
clima = "☀️";
disputas = 0;
alimentosInfectados = 0;

atualizarFamilias();
atualizarPainelClima();

  criaturas = [];
  nascimentos = 0;
  mortes = 0;
  geracao = 1;
  tick = 0;
  historico = [];
  selecionada = null;

  for (let i = 0; i < Number($("popInicial").value); i++) {
    criaturas.push(criarCriatura());
  }

  criarComida(Number($("foodInicial").value));
  criarObstaculos(Number($("obsInicial").value));

  atualizarIndicadores();
  desenhar();
  desenharGrafico();

  $("status").textContent = "🌱 Um novo ecossistema está pronto!";
}

// ========================================
// 🧠 INTELIGÊNCIA E MOVIMENTAÇÃO
// ========================================

function moverCriatura(c) {

  // Clima influencia o gasto de energia
let gastoClima = 1;

if (climaAtual === "Calor") gastoClima = 1.5;
if (climaAtual === "Frio") gastoClima = 1.4;
if (climaAtual === "Tempestade") gastoClima = 1.2;

c.energia -= c.metabolismo * gastoClima;

// Criaturas doentes perdem energia
if (c.infectada) {
  c.energia -= 0.25;
  c.diasDoente++;

  // Recuperação natural
  if (c.diasDoente > 350) {
    c.infectada = false;
    c.diasDoente = 0;
  }
}
  c.cooldown--;

  let alvo = null;
  let menorDistancia = c.visao;

  // Procurar comida dentro do alcance da visão
  for (const comida of comidas) {

    const distancia = Math.hypot(
      comida.x - c.x,
      comida.y - c.y
    );

    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      alvo = comida;
    }
  }

  if (alvo) {

    // Perseguir alimento
    const dx = alvo.x - c.x;
    const dy = alvo.y - c.y;

    c.direcao = Math.atan2(dy, dx);

  } else {

    // Explorar o ambiente
    c.direcao += (Math.random() - 0.5) * 0.4;
  }

  // Movimento
  c.x += Math.cos(c.direcao) * c.velocidade;
  c.y += Math.sin(c.direcao) * c.velocidade;

  c.movimento += 0.12;

  // Limites do ambiente
  if (c.x < c.tamanho || c.x > canvas.width - c.tamanho) {
    c.direcao = Math.PI - c.direcao;
  }

  if (c.y < c.tamanho || c.y > canvas.height - c.tamanho) {
    c.direcao = -c.direcao;
  }

  c.x = Math.max(c.tamanho, Math.min(canvas.width - c.tamanho, c.x));
  c.y = Math.max(c.tamanho, Math.min(canvas.height - c.tamanho, c.y));

  // Desviar dos obstáculos
  for (const o of obstaculos) {

    const dx = c.x - o.x;
    const dy = c.y - o.y;
    const distancia = Math.hypot(dx, dy);

    if (distancia < o.tamanho + c.tamanho + 5) {

      const d = distancia || 1;

      c.x += dx / d * 5;
      c.y += dy / d * 5;

      c.direcao = Math.atan2(dy, dx);
    }
  }

  
const indice = comidas.findIndex(comida =>
  Math.hypot(comida.x - c.x, comida.y - c.y) <
  c.tamanho + 10
);

if (indice !== -1) {
  const alimento = comidas[indice];

  comidas.splice(indice, 1);

  if (alimento.infectada) {

    // Resistência genética diminui a chance de adoecer
    if (Math.random() > c.resistencia) {
      c.infectada = true;
      c.diasDoente = 0;

      $("status").textContent =
        "🤒 Uma criatura comeu alimento contaminado!";
    }

  } else {
    c.energia = Math.min(150, c.energia + 38);
    c.comidas++;
  }
}


  if (indice !== -1) {

    comidas.splice(indice, 1);

    c.energia = Math.min(150, c.energia + 38);
    c.comidas++;
  }

  // Reprodução com herança genética e mutações
  if (
    c.energia >= 120 &&
    c.cooldown <= 0 &&
    criaturas.length < 100
  ) {

    const filho = criarCriatura(c);

    c.energia -= 55;
    c.cooldown = 180;

    criaturas.push(filho);
    nascimentos++;

    geracao = Math.max(geracao, filho.geracao);
  }
}

// ========================================
// ⏱️ ATUALIZAÇÃO DO ECOSSISTEMA
// ========================================

function atualizar() {
    contadorClima++;

if (contadorClima >= 600) {
  contadorClima = 0;
  mudarClima();
  atualizarPainelClima();
}

  const atuais = [...criaturas];

  for (const c of atuais) {
    if (criaturas.includes(c)) {
      moverCriatura(c);
    }
  
function verificarDisputas() {

  for (let i = 0; i < criaturas.length; i++) {
    const a = criaturas[i];

    for (let j = i + 1; j < criaturas.length; j++) {
      const b = criaturas[j];

      const comidaA = comidas.reduce((melhor, comida) => {
        const d = Math.hypot(comida.x-a.x, comida.y-a.y);
        return !melhor || d < melhor.d ? { comida, d } : melhor;
      }, null);

      const comidaB = comidas.reduce((melhor, comida) => {
        const d = Math.hypot(comida.x-b.x, comida.y-b.y);
        return !melhor || d < melhor.d ? { comida, d } : melhor;
      }, null);

      const distancia = Math.hypot(a.x-b.x, a.y-b.y);

      if (
        comidaA && comidaB &&
        comidaA.comida === comidaB.comida &&
        distancia < 25 &&
        comidaA.d < 100 &&
        comidaB.d < 100 &&
        Math.random() < 0.04
      ) {
        disputas++;

        if (a.forca >= b.forca) {
          b.energia -= 2;
          b.direcao += Math.PI;
        } else {
          a.energia -= 2;
          a.direcao += Math.PI;
        }
      }
    }
  }
}

  
    
  
    atualizarFamilias();
atualizarPainelClima();      }


  // Eliminar criaturas sem energia
  const sobreviventes = criaturas.filter(c => c.energia > 0);

  mortes += criaturas.length - sobreviventes.length;
  criaturas = sobreviventes;

  // Alimentos reaparecem lentamente
  if (comidas.length < 8 && Math.random() < 0.25) {
    comidas.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height
    });
  }

  if (selecionada && !criaturas.includes(selecionada)) {
    selecionada = null;
  }

  atualizarIndicadores();
  desenhar();

  // Atualizar histórico
  if (tick % 10 === 0) {
    historico.push({
      tick,
      valor: criaturas.length
    });

    if (historico.length > 100) {
      historico.shift();
    }

    desenharGrafico();
  }

  if (criaturas.length === 0) {
    parar();
    $("status").textContent =
      "💀 Extinção! Todas as criaturas morreram. Experimente outro ambiente!";
  }
}

// ========================================
// 🎨 DESENHO DAS CRIATURAS
// ========================================

function desenharCriatura(c) {

  ctx.save();
  ctx.translate(c.x, c.y);

  // Movimento animado
  const pulso = Math.sin(c.movimento) * 1.5;

  ctx.rotate(c.direcao);

  // Sombra
  ctx.fillStyle = "#00000020";
  ctx.beginPath();
  ctx.ellipse(1, c.tamanho + 5, c.tamanho, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cauda
  ctx.fillStyle = `hsl(${c.cor}, 65%, 38%)`;
  ctx.beginPath();
  ctx.moveTo(-c.tamanho * 0.5, 0);
  ctx.lineTo(-c.tamanho * 1.6, -5);
  ctx.lineTo(-c.tamanho * 1.3, 5);
  ctx.closePath();
  ctx.fill();

  // Antenas
  ctx.strokeStyle = `hsl(${c.cor}, 60%, 32%)`;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(-3, -c.tamanho + 2);
  ctx.quadraticCurveTo(-8, -c.tamanho - 12, -9, -c.tamanho - 14);
  ctx.moveTo(3, -c.tamanho + 2);
  ctx.quadraticCurveTo(8, -c.tamanho - 12, 9, -c.tamanho - 14);
  ctx.stroke();

  // Pontas das antenas
  ctx.fillStyle = "#ffe36d";
  ctx.beginPath();
  ctx.arc(-9, -c.tamanho - 14, 3, 0, Math.PI * 2);
  ctx.arc(9, -c.tamanho - 14, 3, 0, Math.PI * 2);
  ctx.fill();

  // Corpo
  ctx.fillStyle = `hsl(${c.cor}, 72%, 58%)`;
  ctx.strokeStyle = `hsl(${c.cor}, 70%, 32%)`;
  ctx.lineWidth = 2;

  ctx.beginPath();

  if (c.forma === 0) {
    // Redondinho
    ctx.ellipse(0, pulso, c.tamanho, c.tamanho * 0.9, 0, 0, Math.PI * 2);
  }

  if (c.forma === 1) {
    // Oval
    ctx.ellipse(0, pulso, c.tamanho * 1.2, c.tamanho * 0.75, 0, 0, Math.PI * 2);
  }

  if (c.forma === 2) {
    // Corpo pontudo
    ctx.moveTo(-c.tamanho, c.tamanho * 0.6);
    ctx.quadraticCurveTo(-c.tamanho * 1.2, -c.tamanho, 0, -c.tamanho);
    ctx.quadraticCurveTo(c.tamanho * 1.2, -c.tamanho, c.tamanho, c.tamanho * 0.6);
    ctx.quadraticCurveTo(0, c.tamanho * 1.2, -c.tamanho, c.tamanho * 0.6);
  }

  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Barriguinha
  ctx.fillStyle = `hsl(${c.cor}, 80%, 82%)`;
  ctx.beginPath();
  ctx.ellipse(0, c.tamanho * 0.35, c.tamanho * 0.55, c.tamanho * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // Olhos
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.arc(4, -3, c.tamanho * 0.24, 0, Math.PI * 2);
  ctx.arc(4, 5, c.tamanho * 0.24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#26352c";
  ctx.beginPath();
  ctx.arc(5, -3, c.tamanho * 0.11, 0, Math.PI * 2);
  ctx.arc(5, 5, c.tamanho * 0.11, 0, Math.PI * 2);
  ctx.fill();

  // Bochechas
  ctx.fillStyle = "#ff9caa";
  ctx.beginPath();
  ctx.arc(c.tamanho * 0.65, 9, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Contorno de seleção
  if (selecionada === c) {
    ctx.strokeStyle = "#ffcb45";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.tamanho + 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Barra de energia
  const largura = c.tamanho * 2.5;
  const x = c.x - largura / 2;
  const y = c.y - c.tamanho - 13;

  ctx.fillStyle = "#55555555";
  ctx.fillRect(x, y, largura, 4);

  ctx.fillStyle = c.energia > 60 ? "#35aa50" : "#ed813c";
  ctx.fillRect(x, y, largura * Math.max(0, c.energia / 150), 4);
}

// ========================================
// 🌎 DESENHAR O MUNDO
// ========================================

function desenhar() {

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Grama
  ctx.fillStyle = "#bce5a6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Manchas de vegetação
  for (let i = 0; i < 45; i++) {
    const x = (i * 97) % canvas.width;
    const y = (i * 61) % canvas.height;

    ctx.fillStyle = i % 2 ? "#a8d994" : "#ccecb8";
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flores decorativas
  for (let i = 0; i < 20; i++) {
    const x = (i * 137 + 30) % canvas.width;
    const y = (i * 89 + 20) % canvas.height;

    ctx.fillStyle = "#fff0a4";
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Árvores
  for (const o of obstaculos) {

    ctx.fillStyle = "#795438";
    ctx.fillRect(o.x - 4, o.y, 8, o.tamanho);

    ctx.fillStyle = "#347f42";
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.tamanho, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#55a65b";
    ctx.beginPath();
    ctx.arc(o.x - 5, o.y - 5, o.tamanho * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  
  for (const comida of comidas) {
  ctx.font = "19px Arial";
  ctx.textAlign = "center";

  ctx.fillText(
    comida.infectada ? "☠️" : "🍎",
    comida.x,
    comida.y + 7
  );
}

  // Criaturas
  for (const c of criaturas) {
    desenharCriatura(c);
  }

  ctx.textAlign = "left";
}

// ========================================
// 📊 INDICADORES
// ========================================

function atualizarIndicadores() {

  $("populacao").textContent = criaturas.length;
  $("alimentos").textContent = comidas.length;
  $("nascimentos").textContent = nascimentos;
  $("mortes").textContent = mortes;
  $("geracao").textContent = geracao;
}

// ========================================
// 📈 GRÁFICO
// ========================================

function desenharGrafico() {

  const w = grafico.width;
  const h = grafico.height;

  gtx.clearRect(0, 0, w, h);

  gtx.strokeStyle = "#dce9d8";

  for (let i = 1; i <= 4; i++) {
    const y = h - i * h / 5;
    gtx.beginPath();
    gtx.moveTo(0, y);
    gtx.lineTo(w, y);
    gtx.stroke();
  }

  if (historico.length < 2) return;

  const max = Math.max(10, ...historico.map(p => p.valor));

  gtx.beginPath();

  historico.forEach((p, i) => {

    const x = i * w / (historico.length - 1);
    const y = h - (p.valor / max) * (h - 20) - 5;

    if (i === 0) gtx.moveTo(x, y);
    else gtx.lineTo(x, y);
  });

  gtx.strokeStyle = "#25834d";
  gtx.lineWidth = 4;
  gtx.stroke();
}

// ========================================
// ▶ CONTROLES
// ========================================

function executar() {

  if (rodando) return;

  rodando = true;

  $("status").textContent = "🌱 Ecossistema em evolução!";

  intervalo = setInterval(() => {
    tick++;
    atualizar();
  }, 70);
}

function parar() {

  rodando = false;
  clearInterval(intervalo);
  intervalo = null;
}

$("iniciar").addEventListener("click", executar);

$("pausar").addEventListener("click", () => {
  parar();
  $("status").textContent = "⏸ Ecossistema pausado.";
});

$("reiniciar").addEventListener("click", () => {
  iniciarMundo();
});

$("aplicar").addEventListener("click", () => {
  iniciarMundo();
  $("status").textContent = "⚙️ Novo ambiente configurado!";
});

// ========================================
// 🎮 MODOS DE INTERAÇÃO
// ========================================

function selecionarModo(novoModo, texto) {
  modo = novoModo;

  if ($("modoAtual")) {
    $("modoAtual").textContent = "Modo atual: " + texto;
  }
}

if ($("modoObservar")) {
  $("modoObservar").addEventListener("click", () => {
    selecionarModo("observar", "👀 Observar criaturas");
  });
}

if ($("modoComida")) {
  $("modoComida").addEventListener("click", () => {
    selecionarModo("comida", "🍎 Plantar alimentos");
  });
}

if ($("modoObstaculo")) {
  $("modoObstaculo").addEventListener("click", () => {
    selecionarModo("obstaculo", "🌳 Construir árvores");
  });
}

// ========================================
// 🖱️ CLICAR NAS CRIATURAS E NO AMBIENTE
// ========================================

canvas.addEventListener("click", evento => {

  const rect = canvas.getBoundingClientRect();

  const x = (evento.clientX - rect.left) * canvas.width / rect.width;
  const y = (evento.clientY - rect.top) * canvas.height / rect.height;

  if (modo === "comida") {

    comidas.push({ x, y });

    $("status").textContent = "🍎 Você colocou alimento no ambiente!";

  } else if (modo === "obstaculo") {

    obstaculos.push({ x, y, tamanho: 17 });

    $("status").textContent = "🌳 Uma nova árvore foi construída!";

  } else {

    const criatura = criaturas.find(c =>
      Math.hypot(c.x - x, c.y - y) < c.tamanho + 12
    );

    if (criatura) {

      selecionada = criatura;

      $("status").textContent =
        `🐛 Criatura | Energia: ${Math.round(criatura.energia)} | Velocidade: ${criatura.velocidade.toFixed(2)} | Visão: ${Math.round(criatura.visao)} | Tamanho: ${criatura.tamanho.toFixed(1)} | Metabolismo: ${criatura.metabolismo.toFixed(2)} | Geração: ${criatura.geracao}`;

    } else {

      selecionada = null;
      $("status").textContent = "👀 Clique em uma criatura para conhecer seu DNA!";
    }
  }

  atualizarIndicadores();
  desenhar();
});

// ========================================
// 🎚️ MOSTRAR VALORES DOS CONTROLES
// ========================================

$("popInicial").addEventListener("input", e => {
  $("valorPop").textContent = e.target.value;
});

$("foodInicial").addEventListener("input", e => {
  $("valorFood").textContent = e.target.value;
});

$("obsInicial").addEventListener("input", e => {
  $("valorObs").textContent = e.target.value;
});


function mudarClima() {

  const climas = [
    { nome: "Sol", emoji: "☀️" },
    { nome: "Chuva", emoji: "🌧️" },
    { nome: "Frio", emoji: "❄️" },
    { nome: "Calor", emoji: "🔥" },
    { nome: "Tempestade", emoji: "⛈️" }
  ];

  const novo = climas[
    Math.floor(Math.random() * climas.length)
  ];

  climaAtual = novo.nome;
  clima = novo.emoji;

  $("status").textContent =
    `${clima} O clima mudou para ${climaAtual}!`;

  // Chuva faz aparecer mais comida
  if (climaAtual === "Chuva") {
    for (let i = 0; i < 8; i++) {
      comidas.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        infectada: Math.random() < 0.10
      });
    }
  }
}

function verificarDisputas() {

  for (let i = 0; i < criaturas.length; i++) {

    const a = criaturas[i];

    for (let j = i + 1; j < criaturas.length; j++) {

      const b = criaturas[j];

      const distancia = Math.hypot(
        a.x - b.x,
        a.y - b.y
      );

      // Disputa quando duas criaturas se aproximam
      // e estão procurando o mesmo alimento.
      if (distancia < 17) {

        const disputa = Math.random() < 0.04;

        if (disputa) {

          disputas++;

          if (a.forca >= b.forca) {
            b.energia -= 2;
            b.direcao += Math.PI;
          } else {
            a.energia -= 2;
            a.direcao += Math.PI;
          }
        }
      }
    }
  }
}

function atualizarFamilias() {

  const painel = $("painelFamilias");
  if (!painel) return;

  const grupos = {};

  for (const c of criaturas) {
    if (!grupos[c.familia]) {
      grupos[c.familia] = [];
    }

    grupos[c.familia].push(c);
  }

  const lista = Object.entries(grupos)
    .sort((a, b) => b[1].length - a[1].length);

  painel.innerHTML = lista.length
    ? lista.map(([id, membros]) => `
        <div class="familia">
          <strong>🧬 Família ${id}</strong>
          <span>${membros.length} membros</span>
          <span>Geração máxima: ${
            Math.max(...membros.map(c => c.geracao))
          }</span>
        </div>
      `).join("")
    : "Todas as famílias foram extintas.";
}

function atualizarPainelClima() {
  const painel = $("painelClima");

  if (painel) {
    painel.textContent = `${clima} ${climaAtual}`;
  }
}





// ========================================
// 🌱 INICIALIZAR
// ========================================

iniciarMundo();
