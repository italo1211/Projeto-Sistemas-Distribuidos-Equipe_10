//Criamos um servidor para receber dados
const fs = require('fs');
const path = require ('path');

const APP_DIR = path.join(__dirname, '..', 'app');

const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
};
const http = require('http').createServer((req, res) =>{
    // deixa o Socket.IO cuidar das rotas /socket.io/*
    if (req.url.startsWith('/socket.io')) return;

    const rota = req.url === '/' ? 'index.html' :req.url;
    const caminhoArquivo = path.join(APP_DIR, rota);

    //evita acesso fora da pasta app/
    if (!caminhoArquivo.startsWith(APP_DIR)){
        res.writeHead(403);
        return res.end('acesso negado')
    }

    const ext = path.extname(caminhoArquivo);
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    fs.readFile(caminhoArquivo, (err, data) =>{
        if (err){
            res.writeHead(404);
            return res.end('Arquivo nao encontrado');
        }
        res.writeHead(200, {'Content-Type': contentType });
        res.end(data);
    })
})
//Pensei em usar essa biblioteca socket.IO porque ela usa websockets de uma
//  maneira mais prática e consegue fazer broadcast no servidor.

//Esse array guarda os históricos de lances, é útil para que quando algum usuário se desconectar, 
//o servidor consiga excluir os lances anteriores do usuário.
//cada item do historico é uma array com o id do user, valor dado e se está conectado no leilão.
let historico_lances = [["David", 300, 1]]


//Essa função serve para descobrir quem é o líder do leilão com base no histórico de lances
//ela retorna a array do maior lance
function get_maior_lance(historico){
    let maior = ["David", 300, 1];
    for (const lance of historico){
        if (lance[1] > maior[1] && lance[2]){
            maior = lance;
        }
    }
    return maior;
}
//Objeto com as informações do leilão
let estado = {item_leiloado: "Apontador laser de David", tempo: 180, lider: "David", maior_lance: 300, acabou: false}


//Função que atualiza os clientes segundo a segundo, passando o dict estado e a array historico_lances.
//Quando o tempo termina, começa a emitir o sinal "fim" para os clientes, com o ganhador do leilão.
function atualizar_clientes(estado, socket) {
    if (estado.tempo > 0) {
        socket.emit('update', estado);
        socket.emit('history', historico_lances);
    }
    else {
        socket.emit('fim', estado.lider)
    }

}

//lógica de tempo do leilão
function atualizar_leilao(estado){
    if (estado.tempo > 0){
        estado.tempo -= 1;
    }
}

//Usado para decrementar o tempo de leilão a cada segundo passado.
setInterval(atualizar_leilao, 1000, estado);

const io = require('socket.io')(http, {
    cors: { origin: '*' }
});

// evento de nova conexão
io.on('connection', socket => {
    console.log(`O usuário ${socket.id} se conectou.`);
    socket.emit('id', socket.id);
    //Aqui o server fica escutando pelo evento "comando" lançado por um cliente, onde o comando pode ser o BID
    //que tenta estabelecer um novo lance ou status que mostra o status atual do leilão (talvez rever o uso do status
    //já que a gente atualiza segundo a segundo já.)
    // o evento "response" emitido aqui retorna o feedback ao cliente
    socket.on('comando', comando => {
    if(estado.tempo>0){ //if que ignora comandos que forem feitos após o encerramento do leilao

        if (comando.toUpperCase().startsWith("BID")){//caso seja digitado em maiuscula ou minuscula, o comando será reconhecido
            let valor = comando.slice(4);

            valor = Number(valor);
            //Se o lance for inválido por não ser um número ou ser infinito.
            if(Number.isNaN(valor)){
                socket.emit('response', "O valor deve ser válido!");
                console.log(`O usuário ${socket.id} inseriu um valor inválido`);
            }
                //Se o lance for aceito...
            else if (valor > estado.maior_lance && historico_lances[historico_lances.length - 1][0] != socket.id) {
                historico_lances.push([socket.id, valor, 1]);
                lider_lance = get_maior_lance(historico_lances);
                estado.lider = lider_lance[0];
                estado.maior_lance = lider_lance[1];
                socket.emit('response', "O valor é maior que o lance do lider atual! Você é o líder do leilão!");
                
                console.log(`O usuário ${socket.id} deu o maior lance! Lance atualizado para ${estado.maior_lance}`);
            } 
            else if (historico_lances[historico_lances.length - 1][0] == socket.id){
                socket.emit('response', "Você já é o líder do leilão!");
                console.log(`O usuário ${socket.id} deu um lance de ${valor}, mas o usuário já é o líder do leilão.`);
            }
            else{
                socket.emit('response', "O valor não é maior que o lance do lider atual.");
                console.log(`O usuário ${socket.id} deu um lance de ${valor}, mas é menor que o maior de ${estado.maior_lance}.`);
            }
        
        }
        else if (comando.toLowerCase() === 'status'){ //agora mesmo que o comando seja digitado com letras maiusculas e minusculas, ele será reconhecido
                socket.emit('response', `O leilão está em andamento! Maior lance: ${estado.maior_lance}`);
                console.log(`O usuário ${socket.id} pediu o status do leilão.`);
        }
        else {
            socket.emit('response', "Comando não reconhecido.");
            console.log(`O usuário ${socket.id} enviou um comando desconhecido.`);
        }
    }
    else{
        socket.emit('response', "O leilão já chegou ao fim.");
    }
})
    //Quando um cliente desconecta, os lances dados por ele são invalidados do histórico e uma mensagem é logada no terminal
    socket.on("disconnect", (reason) => {
        console.log(`O user ${socket.id} se desconectou!`)
        for ( const username_lance of historico_lances){
            if (username_lance[0] == socket.id){
                username_lance[2] = 0;
                lider_lance = get_maior_lance(historico_lances);
                estado.lider = lider_lance[0];
                estado.maior_lance = lider_lance[1];
            }
        }
    });
    //Isso aqui fica repetindo de segundo a segundo e emite o estado do leilão aos clientes, uma vez que chama a função atualizar clientes lá em cima.
    //emite o evento "update" que manda o estado atualizado do leilão e o evento "history" que manda o histórico de lances.
    setInterval(atualizar_clientes, 1000, estado, socket);
})

http.listen(8080, '0.0.0.0', () => console.log('listening on http://0.0.0.0:8080'));