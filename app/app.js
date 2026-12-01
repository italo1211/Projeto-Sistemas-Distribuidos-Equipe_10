const socket = io()

//Da mesma maneira que no server.js, os clientes utilizam a biblioteca socket.IO

let id = ""

let isLeader = false;

//Aqui o código pega os elementos do html para mudar o texto deles depois
const user = document.getElementById("user");
const leader = document.getElementById("lider");
const time = document.getElementById("tempo");
const bid = document.getElementById("maior_lance");
const item = document.getElementById("item");

const historico_lista = document.getElementById("lista_eventos");

const server_message = document.getElementById("server_message");

const info_leilao = document.getElementById("info");

const alerta = document.getElementById("alertas");

//fica esperando novas atualizações do server e muda o texto do html
socket.on('update', msg => {

    leader.textContent = msg.lider
    time.textContent = msg.tempo
    bid.textContent = msg.maior_lance
    item.textContent = msg.item_leiloado

    if (msg.lider == id) {
        isLeader = true;
    }
    else if (isLeader) {
        alerta.textContent = "Você perdeu a liderança!";
        isLeader = false;
        setTimeout(() => {
            alerta.textContent = ""
        }, 4000);
    }
})

//fica esperando o feedback do server sobre o comando mandado
socket.on('response', response => {
    server_message.textContent = response
    setTimeout(() => {
    m_timeout = server_message.textContent = "Esperando comando..."
    }, 4000);
})

//Exibe o id do cliente
socket.on('id', user_id => {
    id = user_id;
    user.textContent = user_id;
});

//Exibe o histórico de lances recebido pelo server
socket.on('history', historico => {
    historico_lista.innerHTML = ""
    for (const lance of historico){
        if (lance[2]){
            historico_lista.innerHTML += `
            <li>${lance[0]} deu um lance de ${lance[1]}</li>
        `
        }
    }    
})

//Ao receber o sinal "fim" exibe o id do vencedor e a mensagem que o leilão acabou.
socket.on('fim', (ganhador) => {
    info_leilao.innerHTML = `
        <h1>O leilão chegou ao fim! O vencedor é ${ganhador}!</h1>
    `
})

//Se acontecer algum problema com o servidor, um alerta é exibido.
socket.on('disconnect', () => {
    alerta.textContent = "Algo deu errado e o servidor encerrou a conexão...";
    setTimeout(() => {
            alerta.textContent = ""
        }, 4000);
    }
)

//Aqui ele manda o comando (texto dentro da caixa de texto do html) para o servidor quando o botão "Enviar Comando" é apertado
document.querySelector('button').onclick = () => {

    const comando = document.querySelector('input').value;

    socket.emit('comando', comando);
    
}