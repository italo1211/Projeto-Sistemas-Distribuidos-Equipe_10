# Projeto Leilão Virtual - Sistema Distribuídos

Grupo 10

## Descrição do Projeto

O projeto consiste em um servidor que gerencia os estados de um leilão virtual. Além disso, o projeto também conta com uma interface gráfica web para representar os clientes conectados.

## Decisões tecnológicas

O projeto utiliza principalmente WebSockets implementados por meio da biblioteca Socket.IO. Nós decidimos utilizá-la pois ela permite trabalhar de modo mais prático e moderno com a tecnologia de WebSockets, permitindo a execução de broadcast por parte do servidor, por exemplo.

Essa escolha também se encaixa no leilão porque ele precisa de comunicação full-duplex: o cliente envia lances e o servidor envia atualizações para todos os clientes sem que eles precisem pedir.

## Estrutura do repositório
```bash
/Projeto-Sistemas-Distribuidos-Equipe_10
├── /app                       # Front-End + Cliente
│   ├── app.js                 # Script do cliente
│   ├── index.css              # Estilos da interface gráfica
│   └── index.html             # HTML que mostra a interface gráfica
├── /server                    # Back-End
│   ├── server.js              # Servidor que gerencia o leilão e entrega o front-end
│   └── package.json           # Lista as dependências do projeto
├── DockerFile                 # Configuração da imagem Docker do projeto
├── .dockerignore              # Arquivos ignorados no build do Docker
├── .gitignore                 # Arquivos ignorados pelo Git
└── README.md
```
## Instruções para rodar o projeto

### Rodando localmente com Node.js
Primeiramente certifique-se que tem o Node.js instalado.

Após isso, execute os seguintes comandos no terminal:
```bash
cd server
npm install
node server.js
```
O servidor roda na porta `8080` escutando em `0.0.0.0` e já entrega a interface gráfica automaticamente. Basta abrir o navegador e acessar `http://localhost:8080` (ou `http://<IP_DO_SERVIDOR>:8080` em outras máquinas da mesma sub-rede).

### Rodando com Docker
Certifique-se de que o Docker está instalado e em execução. Na raiz do projeto, execute:
```bash
docker build -f DockerFile -t leilao-virtual .
docker run -d -p 8080:8080 --name leilao leilao-virtual
```
Depois disso, acesse `http://localhost:8080` na máquina servidor ou `http://<IP_DO_SERVIDOR>:8080` a partir de outras máquinas conectadas na mesma sub-rede (lembrando de liberar a porta `8080` no firewall, se necessário).

Comandos úteis para acompanhar ou controlar o servidor no Docker:
```bash
docker logs -f leilao   # Acompanhar os logs do servidor em tempo real
docker restart leilao   # Reiniciar o leilão (reseta tempo, lances e histórico)
docker stop leilao      # Parar o servidor
```

### Como abrir várias interfaces e simular lances simultâneos
Para testar o leilão com múltiplos participantes, basta abrir `http://localhost:8080` em várias abas do navegador (ou acessar `http://<IP_DO_SERVIDOR>:8080` em máquinas diferentes na mesma sub-rede). Cada aba/máquina receberá seu próprio ID de usuário e passará a ver o mesmo estado em tempo real.

Para simular lances simultâneos e testar o desempate:
1. Em duas ou mais abas/máquinas, digite um lance com o mesmo valor (por exemplo, `BID 2000`) na caixa de comandos.
2. Envie o comando ao mesmo tempo nos clientes.
3. Apenas o primeiro lance processado pelo servidor será aceito e assumirá a liderança, enquanto o outro cliente receberá a mensagem de rejeição e o histórico será atualizado para todos.
4. Para testar a perda de liderança, envie um lance maior (por exemplo, `BID 2500`) a partir de outro cliente e observe o alerta exibido para o antigo líder.

## Estado atual do projeto
Atualmente, o projeto já está com o fluxo completo do leilão implementado e pronto para rodar tanto localmente quanto em rede via Docker. Além das regras de negócio entre clientes e servidor, da atualização segundo a segundo do estado do leilão e dos logs no terminal do servidor, o projeto agora também conta com:<br>
- Dockerização do projeto (`DockerFile` e `.dockerignore`), facilitando a execução do servidor em qualquer máquina.<br>
- Servidor HTTP integrado no `server.js` que entrega os arquivos estáticos da interface (`app/`) com proteção contra acesso a diretórios externos e escuta em `0.0.0.0:8080`, permitindo acesso de múltiplos clientes na mesma sub-rede apenas pelo navegador usando o IP da máquina servidor.<br>
- Conexão dinâmica do cliente com Socket.IO (`io()`), conectando automaticamente no servidor de onde a página foi carregada.<br>
- Histórico de lances armazenado no servidor e exibido em tempo real na interface dos clientes.<br>
- Mensagem de encerramento do leilão exibindo o vencedor para todos os clientes quando o tempo chega ao fim.<br>
- Tratamento de desconexão dos clientes, removendo os lances do usuário que saiu do histórico e recalculando o líder e o maior lance atual.<br>
- Alerta na interface do cliente caso ele perca a liderança do leilão ou caso a conexão com o servidor seja encerrada.<br>
- Estilização da interface gráfica com CSS e exibição do ID do usuário conectado.<br>
- Correções de bugs nos alertas, no reconhecimento de comandos e no controle de liderança.

## Estado central e protocolos
O estado do leilão fica armazenado na memória da máquina utilizada para rodar o servidor. Ele guarda o item leiloado, o maior lance atual, o líder, o tempo restante até o fim do leilão, o indicador de encerramento e o histórico de lances.

Os dados são mandados por meio de WebSockets coordenados pela biblioteca Socket.IO, o payload máximo utilizado é de 1000000 bytes. As mensagens são enviadas em formato JSON.

O cliente pode enviar os seguintes comandos ao servidor (tanto em maiúsculas quanto em minúsculas):
- `BID "valor"` para dar um lance.
- `status` para saber se o leilão ainda está em andamento e qual é o maior lance atual.

O leilão acontece de forma organizada com as seguintes regras de negócio:<br>
- Ao se conectar, o cliente recebe seu ID de usuário e o visualiza na interface.<br>
- Para enviar um lance ou consultar o status, o cliente digita o comando na caixa de input e clica no botão "Enviar comando".<br>
- O servidor retorna um feedback para cada comando enviado, exibido temporariamente na área de mensagens da interface.<br>
- Para se desconectar do leilão o cliente pode fechar a aba. Quando isso acontece, o servidor registra a saída no terminal, remove os lances anteriores desse cliente do histórico e recalcula o maior lance e o líder atual.<br>
- Caso o servidor encerre a conexão por algum problema, o cliente exibe um alerta informando a queda da conexão.<br>
- O cliente é atualizado de segundo a segundo com o lance atual e líder, histórico de lances, tempo até o final (em segundos) e o item sendo leiloado, sendo essas informações representadas na interface.<br>
- Se o cliente que estava na liderança for superado por outro participante, um alerta é exibido na tela avisando que ele perdeu a liderança.<br>
- O servidor mostra no terminal mensagens informativas sobre os eventos ocorridos no leilão (conexões, desconexões, lances aceitos/recusados e comandos recebidos).<br>
- Os lances vêm em ordem recebida (fila).<br>
- O servidor envia o estado atual do leilão e o histórico de lances aos clientes de segundo a segundo.<br>
- O lance recebido pelo servidor só é aceito caso seja maior que o maior lance atual armazenado nele e o cliente não seja o líder atual.<br>
- Ao fim do leilão, o servidor envia o vencedor para os clientes, que exibem na interface a mensagem de encerramento com o ganhador. Comandos enviados após o término são recusados.

## Regras de validação
Um lance só será aceito se o valor tiver sido informado e for um número, se o leilão ainda estiver aberto, se o valor for maior que o maior lance atual e se o cliente ainda não for o líder atual do leilão. Se alguma dessas regras falhar, o servidor responde com uma mensagem informando o motivo para o cliente e o estado do leilão não muda.

## Sincronização e desempate
Os lances serão processados em ordem de chegada ao servidor (fila), um de cada vez: o servidor termina de tratar um lance antes de começar o próximo. O Node.js trata os eventos em uma única thread, o que ajuda a garantir isso.

Em caso de empate (dois lances com o mesmo valor), vale o primeiro que o servidor processar. O segundo é recusado, porque o lance precisa ser maior que o lance atual.
