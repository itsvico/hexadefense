const tela = document.getElementById('jogo');
const contexto = tela.getContext('2d');
const menu = document.getElementById('menu');
const botaoReiniciar = document.getElementById('reiniciar');
const rodape = document.getElementById('rodape');

let jogoIniciado = false;
let fimDeJogo = false;
let pontuacao = 0;
let vidas = 3;
let nivel = 1;
let chefe = null;
let posicaoPonteiroX = 500;
let tempoTiroDuplo = 0;
let recordeSalvo = Number(localStorage.getItem('recordeGalaga')) || 0;

const tirosJogador = [];
const tirosInimigos = [];
const inimigos = [];
const estrelas = [];
const poderes = [];

const sons = {
    morte: new Audio('audios/death.mp3'),
    fimDeJogo: new Audio('audios/gameover.mp3'),
    hit: new Audio('audios/hit.mp3'),
    hover: new Audio('audios/hover.mp3'),
    poder: new Audio('audios/powerup.mp3'),
    tiro: new Audio('audios/tiro.mp3')
};

const musicas = {
    menu: new Audio('audios/musica.mp3'),
    jogo: new Audio('audios/musica2.mp3')
};

musicas.menu.loop = true;
musicas.jogo.loop = true;
musicas.menu.volume = 0.45;
musicas.jogo.volume = 0.45;

const jogador = {
    x: 400,
    y: 400,
    largura: 100,
    altura: 100,
    dano: 0,
    tremor: 0,
    caixa: { x: 25, y: 30, largura: 50, altura: 40 }
};

function tocarSom(nome) {
    const som = sons[nome];
    if (!som) return;

    const copia = som.cloneNode();
    copia.volume = 0.75;
    copia.play().catch(() => {});
}

function tocarMusica(nome) {
    Object.values(musicas).forEach(musica => {
        musica.pause();
        musica.currentTime = 0;
    });

    return musicas[nome].play();
}

function pararMusicas() {
    Object.values(musicas).forEach(musica => musica.pause());
}

function tentarTocarMusicaMenu() {
    if (jogoIniciado) return;
    tocarMusica('menu').catch(() => {
        document.addEventListener('pointerdown', iniciarMusicaMenuAposInteracao, { once: true });
        document.addEventListener('mousemove', iniciarMusicaMenuAposInteracao, { once: true });
        document.addEventListener('keydown', iniciarMusicaMenuAposInteracao, { once: true });
    });
}

function iniciarMusicaMenuAposInteracao() {
    if (!jogoIniciado) tocarMusica('menu').catch(() => {});
}

function imagem(caminho) {
    const arquivo = new Image();
    arquivo.src = caminho;
    return arquivo;
}

const imagemNave = imagem('imagens/nave.png');
const imagemAlien = imagem('imagens/alien.png');
const imagemChefe = imagem('imagens/boss.png');
const imagensPoder = {
    vida: imagem('imagens/poder_vida.png'),
    tiroDuplo: null,
    pontos: imagem('imagens/poder_pontos.png')
};

imagemNave.onload = () => {
    const escala = Math.min(1, 140 / imagemNave.naturalWidth);
    jogador.largura = Math.round(imagemNave.naturalWidth * escala);
    jogador.altura = Math.round(imagemNave.naturalHeight * escala);
    jogador.caixa = {
        x: Math.round(jogador.largura * 0.35),
        y: Math.round(jogador.altura * 0.35),
        largura: Math.round(jogador.largura * 0.3),
        altura: Math.round(jogador.altura * 0.3)
    };
    jogador.y = Math.min(jogador.y, tela.height - jogador.altura - 10);
};

imagemAlien.onload = () => {
    inimigos.forEach(inimigo => ajustarCaixaAlien(inimigo));
};

imagemChefe.onload = () => {
    if (chefe) ajustarCaixaChefe(chefe);
};

for (let indice = 0; indice < 120; indice++) {
    estrelas.push({
        x: Math.random() * tela.width,
        y: Math.random() * tela.height,
        tamanho: Math.random() * 2 + 1
    });
}

function criarInimigo(x, y) {
    const inimigo = {
        x,
        y,
        largura: 68,
        altura: 68,
        velocidade: 0.03 + (nivel - 1) * 0.01,
        dano: 0,
        tremor: 0,
        tempoDestruicao: 0
    };

    ajustarCaixaAlien(inimigo);
    inimigos.push(inimigo);
}

function criarTiro(lista, x, y, largura = 4, altura = 7) {
    lista.push({ x, y, largura, altura });
}

function criarFrota() {
    const linhas = 2 + Math.floor((nivel - 1) / 2);
    const colunas = 8 + Math.min(2, Math.floor((nivel - 1) / 2));
    const inicioX = (tela.width - colunas * 80) / 2 + 20;

    for (let linha = 0; linha < linhas; linha++) {
        for (let coluna = 0; coluna < colunas; coluna++) {
            criarInimigo(inicioX + coluna * 80, 60 + linha * 60);
        }
    }
}

function criarPoder(x, y) {
    const tipos = ['vida', 'tiroDuplo', 'pontos'];
    const tipo = tipos[Math.floor(Math.random() * tipos.length)];
    const tamanho = tipo === 'pontos' ? 65 : 50;

    poderes.push({
        x,
        y,
        tipo,
        largura: tamanho,
        altura: tamanho,
        velocidade: 2,
        imagem: imagensPoder[tipo],
        caixa: {
            x: Math.round(tamanho * 0.15),
            y: Math.round(tamanho * 0.15),
            largura: Math.round(tamanho * 0.7),
            altura: Math.round(tamanho * 0.7)
        }
    });
}

function criarChefe() {
    chefe = {
        x: 430,
        y: 60,
        largura: 170,
        altura: 170,
        vida: 20 + nivel * 10,
        direcao: 1.2 + nivel * 0.25,
        dano: 0,
        tremor: 0
    };
    ajustarCaixaChefe(chefe);
}

function ajustarCaixaAlien(inimigo) {
    inimigo.caixa = {
        x: Math.round(inimigo.largura * 0.18),
        y: Math.round(inimigo.altura * 0.16),
        largura: Math.round(inimigo.largura * 0.64),
        altura: Math.round(inimigo.altura * 0.68)
    };
}

function ajustarCaixaChefe(alvoChefe) {
    alvoChefe.caixa = {
        x: Math.round(alvoChefe.largura * 0.14),
        y: Math.round(alvoChefe.altura * 0.12),
        largura: Math.round(alvoChefe.largura * 0.72),
        altura: Math.round(alvoChefe.altura * 0.74)
    };
}

function iniciarJogo() {
    menu.style.display = 'none';
    rodape.style.display = 'none';
    tela.style.display = 'block';
    botaoReiniciar.style.display = 'none';
    tocarMusica('jogo');

    if (jogoIniciado) return;
    criarFrota();
    jogoIniciado = true;
    cicloJogo();
}

function mostrarComoJogar() {
    alert('Mova a nave com o mouse e aperte ESPAÇO para atirar. Colete poderes para ganhar vidas, ativar o tiro duplo e aumentar sua pontuação!');
}

function mostrarCreditos() {
    alert('HEXA DEFENSE - Projeto HTML/CSS/JS feito por Gustavo Vico; Músicas utilizadas: Aquarela do Brazil (Instrumental), Samba do Brasil (Instrumental) - Bellini.');
}

function reiniciarJogo() {
    jogoIniciado = false;
    fimDeJogo = false;
    pontuacao = 0;
    vidas = 3;
    nivel = 1;
    chefe = null;
    tempoTiroDuplo = 0;
    posicaoPonteiroX = 500;

    tirosJogador.length = 0;
    tirosInimigos.length = 0;
    inimigos.length = 0;
    poderes.length = 0;
    estrelas.length = 0;

    jogador.x = 400;
    jogador.y = Math.min(400, tela.height - jogador.altura - 10);
    jogador.dano = 0;
    jogador.tremor = 0;

    for (let indice = 0; indice < 120; indice++) {
        estrelas.push({
            x: Math.random() * tela.width,
            y: Math.random() * tela.height,
            tamanho: Math.random() * 2 + 1
        });
    }

    tela.style.display = 'none';
    botaoReiniciar.style.display = 'none';
    menu.style.display = 'flex';
    rodape.style.display = 'block';
    tocarMusica('menu');
}

function caixaReal(objeto) {
    const caixa = objeto.caixa || { x: 0, y: 0, largura: objeto.largura, altura: objeto.altura };
    return {
        x: objeto.x + caixa.x,
        y: objeto.y + caixa.y,
        largura: caixa.largura,
        altura: caixa.altura
    };
}

function colidir(objetoA, objetoB) {
    const caixaA = caixaReal(objetoA);
    const caixaB = caixaReal(objetoB);
    return caixaA.x < caixaB.x + caixaB.largura &&
        caixaA.x + caixaA.largura > caixaB.x &&
        caixaA.y < caixaB.y + caixaB.altura &&
        caixaA.y + caixaA.altura > caixaB.y;
}

function aplicarDano(alvo, dano = 18, tremor = 12) {
    alvo.dano = dano;
    alvo.tremor = tremor;
    tocarSom('hit');
}

function reduzirEfeitos(alvo) {
    if (alvo.dano > 0) alvo.dano--;
    if (alvo.tremor > 0) alvo.tremor--;
}

function atirarJogador() {
    const centroX = jogador.x + Math.round(jogador.largura / 2);
    const y = jogador.y + Math.round(jogador.altura * 0.15);

    criarTiro(tirosJogador, centroX - 2, y);
    if (tempoTiroDuplo > 0) {
        criarTiro(tirosJogador, centroX - 12, y);
        criarTiro(tirosJogador, centroX + 8, y);
    }
    tocarSom('tiro');
}

function atualizar() {
    if (fimDeJogo) return;

    reduzirEfeitos(jogador);
    jogador.x = Math.max(0, Math.min(tela.width - jogador.largura, posicaoPonteiroX - jogador.largura / 2));

    tirosJogador.forEach(tiro => tiro.y -= 8);
    tirosInimigos.forEach(tiro => tiro.y += 5);

    for (let indice = tirosJogador.length - 1; indice >= 0; indice--) {
        if (tirosJogador[indice].y < 0) tirosJogador.splice(indice, 1);
    }

    for (let indice = tirosInimigos.length - 1; indice >= 0; indice--) {
        if (tirosInimigos[indice].y > tela.height) {
            tirosInimigos.splice(indice, 1);
        } else if (colidir(tirosInimigos[indice], jogador)) {
            tirosInimigos.splice(indice, 1);
            vidas--;
            aplicarDano(jogador, 20, 14);
        }
    }

    atualizarInimigos();
    atualizarChefe();
    atualizarPoderes();

    if (tempoTiroDuplo > 0) tempoTiroDuplo--;
    if (vidas > 0) return;

    fimDeJogo = true;
    pararMusicas();
    tocarSom('fimDeJogo');
    if (pontuacao > recordeSalvo) {
        recordeSalvo = pontuacao;
        localStorage.setItem('recordeGalaga', recordeSalvo);
    }
    botaoReiniciar.style.display = 'inline-block';
}

function atualizarInimigos() {
    const chanceTiro = 0.003 + Math.min(0.025, (nivel - 1) * 0.003);

    if (inimigos.length && Math.random() < chanceTiro) {
        const inimigo = inimigos[Math.floor(Math.random() * inimigos.length)];
        criarTiro(tirosInimigos, inimigo.x + inimigo.largura / 2, inimigo.y + inimigo.altura * 0.8, 4, 12);
        tocarSom('tiro');
    }

    for (let indice = inimigos.length - 1; indice >= 0; indice--) {
        const inimigo = inimigos[indice];
        reduzirEfeitos(inimigo);
        inimigo.y += inimigo.velocidade;

        if (inimigo.tempoDestruicao > 0 && --inimigo.tempoDestruicao === 0) {
            inimigos.splice(indice, 1);
            continue;
        }
        if (inimigo.tempoDestruicao > 0) continue;

        if (colidir(inimigo, jogador)) {
            inimigos.splice(indice, 1);
            vidas--;
            aplicarDano(jogador, 20, 14);
            continue;
        }

        for (let indiceTiro = tirosJogador.length - 1; indiceTiro >= 0; indiceTiro--) {
            if (!colidir(tirosJogador[indiceTiro], inimigo)) continue;
            tirosJogador.splice(indiceTiro, 1);
            aplicarDano(inimigo);
            inimigo.tempoDestruicao = 6;
            pontuacao += 10;
            tocarSom('morte');
            if (Math.random() < 0.15) criarPoder(inimigo.x + inimigo.largura / 2, inimigo.y + inimigo.altura / 2);
            break;
        }
    }

    if (!inimigos.length && !chefe) criarChefe();
}

function atualizarChefe() {
    if (!chefe) return;

    reduzirEfeitos(chefe);
    chefe.x += chefe.direcao;
    if (chefe.x < 0 || chefe.x + chefe.largura > tela.width) chefe.direcao *= -1;

    if (Math.random() < 0.02 + Math.min(0.06, (nivel - 1) * 0.008)) {
        criarTiro(tirosInimigos, chefe.x + chefe.largura / 2, chefe.y + chefe.altura, 8, 20);
        tocarSom('tiro');
    }

    for (let indice = tirosJogador.length - 1; indice >= 0; indice--) {
        if (!colidir(tirosJogador[indice], chefe)) continue;
        tirosJogador.splice(indice, 1);
        chefe.vida--;
        pontuacao += 5;
        aplicarDano(chefe);
    }

    if (chefe.vida > 0) return;
    tocarSom('morte');
    pontuacao += 500;
    nivel++;
    chefe = null;
    criarFrota();
}

function atualizarPoderes() {
    const pontosPoder = { vida: 50, tiroDuplo: 75, pontos: 200 };

    for (let indice = poderes.length - 1; indice >= 0; indice--) {
        const poder = poderes[indice];
        poder.y += poder.velocidade;

        if (poder.y > tela.height) {
            poderes.splice(indice, 1);
            continue;
        }

        if (!colidir(poder, jogador)) continue;
        poderes.splice(indice, 1);
        if (poder.tipo === 'vida') vidas++;
        if (poder.tipo === 'tiroDuplo') tempoTiroDuplo = 300;
        pontuacao += pontosPoder[poder.tipo];
        tocarSom('poder');
    }
}

function deslocamento(alvo, forcaX, forcaY) {
    return alvo.tremor > 0
        ? { x: Math.random() > 0.5 ? forcaX : -forcaX, y: Math.random() > 0.5 ? forcaY : -forcaY }
        : { x: 0, y: 0 };
}

function retangulo(cor, x, y, largura, altura) {
    contexto.fillStyle = cor;
    contexto.fillRect(x, y, largura, altura);
}

function desenharImagemComDano(imagemAlvo, alvo, x, y, corDano = 'rgba(255,0,0,0.75)') {
    contexto.save();
    contexto.drawImage(imagemAlvo, x, y, alvo.largura, alvo.altura);

    if (alvo.dano > 0 && Math.floor(alvo.dano / 2) % 2 === 0) {
        contexto.globalCompositeOperation = 'source-atop';
        contexto.globalAlpha = 0.75;
        retangulo(corDano, x, y, alvo.largura, alvo.altura);
    }

    contexto.restore();
}

function desenhar() {
    contexto.clearRect(0, 0, tela.width, tela.height);

    contexto.fillStyle = 'white';
    estrelas.forEach(estrela => {
        contexto.fillRect(estrela.x, estrela.y, estrela.tamanho, estrela.tamanho);
        estrela.y = estrela.y > tela.height ? 0 : estrela.y + 1;
    });

    desenharPainel();
    desenharJogador();

    contexto.fillStyle = '#e4f8ff';
    tirosJogador.forEach(tiro => contexto.fillRect(tiro.x, tiro.y, tiro.largura, tiro.altura));

    inimigos.forEach(inimigo => {
        const tremorAtual = deslocamento(inimigo, 3, 2);
        desenharImagemComDano(imagemAlien, inimigo, inimigo.x + tremorAtual.x, inimigo.y + tremorAtual.y);
    });

    contexto.fillStyle = 'orange';
    tirosInimigos.forEach(tiro => contexto.fillRect(tiro.x, tiro.y, tiro.largura, tiro.altura));

    desenharPoderes();
    desenharChefe();
    desenharFimDeJogo();
}

function desenharPainel() {

    contexto.font = "bold 15px Arial";
    contexto.textAlign = "left";

    contexto.fillStyle = "rgba(0, 0, 0, 0)";
    contexto.fillText("💚 " + vidas, 16, 30);
    contexto.fillText("⭐ " + pontuacao, 16, 52);
    contexto.fillText("🏆 " + recordeSalvo, 16, 74);
    contexto.fillText("⚽ Lv." + nivel, 16, 96);

    if (tempoTiroDuplo > 0) {
        contexto.fillText("⚡ " + Math.ceil(tempoTiroDuplo / 60) + "s", 16, 118);
    }

    contexto.fillStyle = "#ffffff";
    contexto.fillText("❤ " + vidas, 14, 28);

    contexto.fillStyle = "#ffe600";
    contexto.fillText("⭐ " + pontuacao, 14, 50);

    contexto.fillStyle = "#4fc3ff";
    contexto.fillText("🏆 " + recordeSalvo, 14, 72);

    contexto.fillStyle = "#7cff7c";
    contexto.fillText("⚽ Lv." + nivel, 14, 94);

    if (tempoTiroDuplo > 0) {
        contexto.fillStyle = "#00ff66";
        contexto.fillText("⚡ " + Math.ceil(tempoTiroDuplo / 60) + "s", 14, 116);
    }
}

function desenharJogador() {
    const tremorAtual = deslocamento(jogador, 4, 3);
    const x = jogador.x + tremorAtual.x;
    const y = jogador.y + tremorAtual.y;

    contexto.save();
    contexto.globalAlpha = 0.95;
    contexto.drawImage(imagemNave, x, y, jogador.largura, jogador.altura);

    if (jogador.dano > 0 && Math.floor(jogador.dano / 2) % 2 === 0) {
        contexto.globalCompositeOperation = 'source-atop';
        contexto.globalAlpha = 0.65;
        retangulo('rgba(255,0,0,0.9)', x, y, jogador.largura, jogador.altura);
    }
    contexto.restore();
}

function desenharPoderes() {
    poderes.forEach(poder => {
        contexto.save();
        contexto.globalAlpha = 0.9;

        if (poder.imagem && poder.imagem.complete && poder.imagem.naturalWidth) {
            contexto.drawImage(poder.imagem, poder.x - poder.largura / 2, poder.y - poder.altura / 2, poder.largura, poder.altura);
        } else if (poder.tipo === 'vida') {
            retangulo('#ff69b4', poder.x - 5, poder.y - 5, 10, 10);
            retangulo('#ff69b4', poder.x + 5, poder.y - 5, 10, 10);
            retangulo('#ff69b4', poder.x, poder.y, 10, 10);
        } else if (poder.tipo === 'tiroDuplo') {
            retangulo('#00ff00', poder.x - 7, poder.y, 5, 20);
            retangulo('#00ff00', poder.x + 7, poder.y, 5, 20);
        } else {
            contexto.fillStyle = '#ffff00';
            contexto.beginPath();
            contexto.arc(poder.x, poder.y, 25, 0, Math.PI * 2);
            contexto.fill();
        }
        contexto.restore();
    });
}

function desenharChefe() {

    if (!chefe) return;

    const tremorAtual = deslocamento(chefe, 4, 3);

    desenharImagemComDano(
        imagemChefe,
        chefe,
        chefe.x + tremorAtual.x,
        chefe.y + tremorAtual.y,
        "rgba(255,0,0,.75)"
    );

    const vidaMaxima = 20 + nivel * 10;

    contexto.fillStyle = "rgba(0,0,0,.65)";
    contexto.fillRect(255, 34, 490, 24);

    contexto.fillStyle = "#00C853";
    contexto.fillRect(
        255,
        38,
        (chefe.vida / vidaMaxima) * 490,
        24
    );

    contexto.strokeStyle = "#FFD700";
    contexto.lineWidth = 2;
    contexto.strokeRect(255, 38, 490, 24);

    contexto.fillStyle = "#FFFFFF";
    contexto.font = "bold 18px Arial";
    contexto.textAlign = "center";
    contexto.fillText(
        "👽 ALIEN ALEMÃO",
        500,
        26 
    );

    contexto.textAlign = "left";
}

function desenharFimDeJogo() {
    if (!fimDeJogo) return;

    contexto.save();
    contexto.textAlign = 'center';
    contexto.textBaseline = 'middle';
    contexto.font = '60px Arial';
    contexto.fillStyle = Math.floor(performance.now() / 220) % 2 === 0 ? '#ff2a2a' : '#ffffff';
    contexto.fillText('O SONHO DO HEXA ACABOU', tela.width / 2, tela.height / 2);

    contexto.font = '22px Arial';
    contexto.fillStyle = '#ffffff';
    contexto.fillText('A VIDENTE ESTAVA CERTA.', tela.width / 2, tela.height / 2 + 60);
    contexto.restore();
}

function cicloJogo() {
    if (!jogoIniciado) return;

    atualizar();
    desenhar();
    requestAnimationFrame(cicloJogo);
}

tela.addEventListener('mousemove', evento => {
    posicaoPonteiroX = evento.clientX - tela.getBoundingClientRect().left;
});

document.addEventListener('keydown', evento => {
    if (evento.code === 'Space') evento.preventDefault();
});

document.addEventListener('keyup', evento => {
    if (evento.code !== 'Space') return;
    evento.preventDefault();
    if (jogoIniciado && !fimDeJogo) atirarJogador();
});

document.querySelectorAll('#menu button, #reiniciar').forEach(botao => {
    botao.addEventListener('mouseenter', () => tocarSom('hover'));
});

window.addEventListener('load', () => {
    tentarTocarMusicaMenu();
});
