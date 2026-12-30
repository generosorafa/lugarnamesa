# Lugar à Mesa

## Regulamento da beta 0.012

Uma pessoa joga contra vizinhos controlados pelo computador, começa numa mesa de três lugares e conquista espaço em mesas maiores. Em cada mão, o objetivo é se livrar das cartas. A ordem de chegada define os cargos, que influenciam a troca da mão seguinte.

### Vocabulário

- **Mão** é uma distribuição completa, da entrega das cartas até a classificação de todos.
- **Sequência** começa com uma jogada numa mesa vazia. As jogadas seguintes tentam cobrir a anterior até a mesa ser limpa.
- **Vez** é a oportunidade que uma pessoa tem de jogar ou passar.
- **Bater** é jogar a última carta ou combinação que restava na própria mão.
- **Fase** é uma disputa de várias mãos com a mesma turma.

### Lugares, cargos e baralhos

Os cargos abaixo estão na ordem de chegada. A primeira pessoa a bater vira Presidente. A última fica como Miserável.

| Lugares | Baralhos | Cartas distribuídas | Cargos |
| --- | --- | --- | --- |
| 3 | 1 | 18, 17, 17 | Presidente, Neutro, Miserável |
| 4 | 1 | 13 para cada | Presidente, Vice-Presidente, Pobre, Miserável |
| 5 | 1 | Dois com 11 e três com 10 | Presidente, Vice-Presidente, Neutro, Pobre, Miserável |
| 6 | 2 | Dois com 18 e quatro com 17 | Presidente, Vice-Presidente, Neutro, Neutro, Pobre, Miserável |
| 7 | 2 | Seis com 15 e um com 14 | Presidente, Vice-Presidente, Governador, Neutro, Apertado, Pobre, Miserável |

Cada baralho tem 52 cartas, com quatro naipes e treze valores. A força, da menor para a maior, é **2, 3, 4, 5, 6, 7, 8, 9, 10, J, Q, K, A**. Os naipes têm a mesma força. Com dois baralhos, cartas com a mesma face contam como cartas físicas distintas. Dois Reis de Copas, por exemplo, formam um par válido.

### Embaralhamento e distribuição

1. Antes de cada mão, reúnem-se todas as cartas dos baralhos da fase num só conjunto. O conjunto inteiro é embaralhado antes de qualquer carta ser entregue.
2. Na primeira mão da fase, sorteia-se quem distribui. A cada nova mão, a função passa para o próximo lugar no sentido horário. Os lugares dos personagens ficam fixos durante a fase.
3. A entrega começa no lugar seguinte ao de quem distribui e segue no sentido horário, uma carta por pessoa até o conjunto acabar. Os primeiros lugares na ordem de entrega recebem as cartas que sobrarem da divisão.
4. A ordem embaralhada determina toda a distribuição. Qualquer mão que essa ordem produzir é aceita, inclusive uma com várias cartas baixas, três 4, três 7, três Reis ou três Ases. O resultado anterior, a dificuldade, as cartas já entregues e o personagem de cada lugar ficam fora da decisão do embaralhamento.
5. Na primeira mão da fase, o primeiro lugar a receber carta abre a mesa assim que todos recebem suas cartas. Nas demais, quem conquistou o cargo de Presidente na mão anterior abre a primeira sequência depois das trocas. A distribuição mantém a rotação descrita acima.

As cartas baixas ou altas surgem pela ordem sorteada. As únicas obrigações de entregar cartas específicas aparecem **depois da distribuição**, na troca explícita entre cargos conquistados na mão anterior.

### Jogar e passar

1. Para abrir uma sequência, jogue **uma carta, um par, uma trinca ou uma quadra**. Toda combinação tem cartas de um só valor.
2. Para cobrir, jogue **a mesma quantidade de cartas de um valor estritamente maior**. Um par de Damas cobre um par de 8. Uma trinca de Reis pertence a uma sequência de trincas. Pares de mesmo valor empatam em força e só o valor superior cobre a jogada.
3. O limite é **quatro cartas por jogada**, inclusive com dois baralhos. Quem tiver cinco Valetes pode jogar até quatro e fica com as demais para outra jogada.
4. Numa sequência aberta, é possível passar mesmo tendo uma jogada válida. O passe vale até a sequência acabar. O turno pula quem passou e quem já bateu.
5. Quando a jogada for um Ás ou um grupo de Ases, a sequência termina na hora. Quando a jogada tiver outro valor, a sequência termina após o passe de todas as outras pessoas que ainda têm cartas. As cartas da mesa vão para o descarte. Quem fez a última jogada abre a próxima sequência se ainda tiver cartas. Se já bateu, abre o próximo lugar no sentido horário que ainda tiver cartas. Toda pessoa com cartas volta a participar dessa nova sequência.
6. Uma ação inválida preserva a vez e as cartas disponíveis. A interface apresenta o motivo antes que a pessoa tente de novo.

**Exemplo.** Lia abre com dois 5. Você passa. Beto cobre com dois 9 e ainda tem cartas. Lia passa. Beto abre outra sequência, e você volta a jogar. Se Beto tivesse batido com os 9, abriria o próximo lugar com cartas a partir do lugar dele, seguindo o sentido horário.

### Bater e classificar

- Bater registra a posição imediatamente. A última jogada da pessoa continua sendo a jogada a cobrir naquela sequência, enquanto houver disputa entre quem ficou na mesa.
- Assim que restar uma única pessoa com cartas, a mão termina. Essa pessoa fica em último com as cartas que ainda tinha. Os cargos saem da ordem de chegada da tabela, sem desempate por naipe ou pontos.
- Os dois Neutros da mesa de seis têm a mesma condição na próxima mão. A tela pode mostrar que ficaram em quarto e quinto lugares.

### Troca de cargos

A troca ocorre antes da primeira jogada de cada mão que tenha uma classificação anterior na mesma fase. Na primeira mão todos estão na mesma condição. Ao começar uma fase ou revanche, os cargos serão conquistados na nova mesa.

| Par de cargos | Quem entrega as mais fortes | Quantidade | Quem escolhe o que devolve |
| --- | --- | --- | --- |
| Presidente e Miserável | Miserável | 2 | Presidente |
| Vice-Presidente e Pobre | Pobre | 2 | Vice-Presidente |
| Governador e Apertado | Apertado | 1 | Governador |

1. A troca usa apenas pares presentes. Na mesa de três, só há a troca entre Presidente e Miserável. Na mesa de seis, os dois Neutros ficam fora dela. Na mesa de sete, há os três pares.
2. Quem entrega as cartas mais fortes usa o valor da carta. Se houver mais cartas empatadas do que vagas para completar a entrega, qualquer uma das empatadas serve. Para a versão inicial, o jogo sugere a entrega usando a ordem em que a pessoa recebeu as cartas para resolver o empate.
3. Quem recebe as cartas fortes pode vê-las antes de escolher a devolução. Pode devolver as mais baixas ou qualquer outra combinação da **mão original que acabou de receber na distribuição**, na quantidade exigida. Exemplo. O Presidente pode guardar um par baixo e devolver duas cartas um pouco mais altas e soltas.
4. Cada pessoa termina a troca com a mesma quantidade que recebeu na distribuição. A mesa vê os cargos envolvidos e quantas cartas mudaram de mão. Os valores ficam visíveis apenas para as pessoas que participaram daquela troca.
5. Depois de confirmar todas as devoluções, entram as mãos finais e o Presidente começa a primeira sequência. Toda a mesa espera a conclusão das trocas antes de jogar.
6. A interface mostra primeiro o caminho das cartas fortes e depois o caminho da devolução. As cartas trocadas entre adversários aparecem de costas. A confirmação registra a troca inteira para permitir retomar a partida se a página for recarregada durante a animação.

## Campanha solo

- **Estreia.** Você, Lia e Beto. A primeira mão já vem de um embaralhamento normal. O tutorial ensina a ler a jogada da mesa, selecionar cartas, jogar e passar. Se a pessoa ainda não tiver um par, o guia pode mostrar um exemplo ilustrado fora da mão real. A primeira troca é explicada quando surgir.
- **Progressão inicial.** Uma fase dura três mãos. Chegar a Presidente em pelo menos uma delas abre a fase seguinte ao fim da terceira mão. A condição aparece antes de jogar. A sequência de mesas é 3, 4, 5, 6 e 7 lugares. Cumprir a condição na mesa de sete conclui a campanha inicial.
- **Revanche.** Reabre a fase com a mesma turma e a mesma dificuldade. Começa com uma distribuição nova e todos na condição inicial. A mudança vem das cartas que saírem e das decisões da partida.
- **Dificuldade.** No Fácil, os vizinhos fazem escolhas legais mais imediatas. No Médio, guardam combinações e levam em conta quem está perto de bater. No Difícil, usam melhor as cartas públicas, os passes, as quantidades restantes e o momento das habilidades. Cada adversário usa a própria mão e a informação que teria sentado à mesa, inclusive as trocas das quais participou. Os três níveis usam o mesmo embaralhamento e a mesma distribuição.
- **Identidade.** Nome e retrato aparecem antes da primeira jogada. O encerramento da mão mostra quem bateu, quem ganhou cada cargo e quais trocas vêm a seguir. Lia, Beto e Dona Nair são a base do elenco. Os oito personagens podem se alternar entre fases e revanches.

O elenco em discussão inclui **Lia, a Carteira**, que guarda cartas fortes, **Beto, o Apressado**, que se desfaz de combinações cedo, e **Dona Nair**, que presta atenção a quem está perto de bater. **Cida da Bicicletaria**, **Rui, o Chaveiro**, **Jana da Costura**, **Seu Dito da Venda** e **Nina da Rádio** completam a proposta inicial de oito vizinhos. Cada estreia deve tornar o jeito de jogar do personagem perceptível antes de introduzir seu poder.

### Tutorial opcional da beta 0.004

Antes da primeira partida, o jogo pergunta **Você já sabe jogar Presidente?** A opção **Já sei, quero jogar** leva à mesa normal. **Quero aprender** ativa as dicas na Cozinha da Lia, com Lia e Beto. A escolha fica salva no navegador. Quem já tem uma partida pode retomá-la e abrir **Tutorial** quando quiser. Ativar ou encerrar as dicas durante uma partida preserva a mão, a vez e o progresso.

O tutorial acompanha a partida real e mostra uma instrução por vez. O baralho usa o mesmo embaralhamento e distribuição da campanha. Quando a situação pede um exemplo que as cartas da mão atual não permitem, a dica usa cartas ilustrativas fora da partida.

| Momento | O que ensinar |
| --- | --- |
| Antes da primeira jogada | O objetivo é se livrar das cartas. A ordem vai de 2 a Ás. |
| Primeira vez para abrir | Escolha de uma a quatro cartas do mesmo valor e confirme em **Jogar**. |
| Primeira vez para responder | A mesa indica quantas cartas pede. Para cobrir dois 7, por exemplo, servem dois 8 ou um par mais alto. É possível **Passar** mesmo com jogada válida. Se faltar uma jogada válida, o tutorial aponta essa opção. |
| Primeiro passe ou sequência fechada | Quem passa espera a próxima sequência. Um Ás encerra a sequência na hora. Quem fez a última jogada abre de novo se ainda tiver cartas. Se bateu, abre o próximo lugar com cartas. |
| Fim da primeira mão | A classificação mostra seu cargo e os cargos dos rivais. A dica se apoia no resultado que saiu naquela mão. |
| Primeira troca de cargos | O Presidente escolhe duas cartas para devolver. O Miserável entrega as duas mais fortes e recebe duas. Se você for Neutro, a mesa mostra a troca dos outros. Depois da troca, o Presidente abre a mão. |

Na estreia guiada, o tutorial se encerra quando a segunda mão abre. O jogador pode concluir antes pelo comando **Encerrar tutorial** ou consultar **Tutorial** novamente durante uma partida. Quando ativadas no meio do jogo, as dicas começam pela situação que já está na tela.

**Critérios de aceite.** Uma pessoa nova consegue jogar ou passar, identificar seu cargo e seguir até a abertura da segunda mão sem ajuda externa. O teste cobre os caminhos do Presidente, do Miserável e do Neutro. Também confere que o jogador pode seguir direto para a mesa, reabrir as dicas ou recarregar a página sem perder a partida e a preferência. A validação do embaralhamento usa as mesmas regras nos dois caminhos.

### Ordem das próximas revisões

Depois do tutorial, testar as mesas de seis e sete em tela pequena e observar como o segundo baralho afeta a duração. Usar essas partidas para ajustar os critérios da campanha e as decisões dos rivais. A primeira habilidade pessoal será avaliada em uma mesa antes de expandir o elenco de poderes. Para incentivar o retorno, a primeira proposta é a Mesa Livre com as mesas já liberadas. Os ajustes de layout virão a partir das dificuldades observadas durante esses testes.

### Habilidades e vantagens em avaliação

O regulamento de cartas e trocas acima serve para a primeira mesa jogável. A campanha pode introduzir uma habilidade pessoal por vez depois que o jogador conhece o personagem e o jeito dele jogar. Uma habilidade nova pode substituir a anterior em outra fase. A proposta inicial é limitar cada personagem a um uso por fase.

**Exemplo de habilidade pessoal.** Dona Nair pode consultar se um rival escolhido tem um par. A mesa vê quem usou a habilidade. O resultado fica com quem a usou. A ficha do encontro determina quando ela está disponível.

**Exemplo de vantagem de cargo.** Em uma fase experimental, o Miserável poderia escolher duas cartas entre três opções apresentadas na devolução pelo Presidente. Essa variação altera apenas a escolha da devolução e precisa ser anunciada antes da mão. A troca normal usa a quantidade e o procedimento da seção de cargos.

Antes de usar uma habilidade na campanha, definir o gatilho, a disponibilidade, o alvo, o efeito, a duração e quem recebe a informação. Testar se ela muda uma decisão que o jogador reconhece e se a mesa continua fácil de ler.

## Requisitos para implementar a aleatoriedade

- Dar um identificador a cada carta física, incluindo o baralho de origem. Conservar exatamente 52 ou 104 cartas entre as mãos individuais, a mesa e o descarte. Ao fechar a mão, reunir as cartas para a próxima distribuição.
- Usar **Fisher–Yates** no conjunto completo. Partir da última posição e avançar para a segunda. A cada posição `i`, começando a contar em zero, sortear um inteiro uniforme de `0` a `i` e trocar as duas posições. Toda escolha depende só do tamanho do intervalo.
- No navegador, obter palavras de 32 bits com `crypto.getRandomValues`. Para um intervalo de `n` valores, aceitar apenas números menores que `floor(2^32 / n) × n` e usar o resto da divisão por `n`. Isso dá o mesmo número de resultados possíveis a cada opção. Quando sair um valor fora desse intervalo, sortear outro para aquele passo. A distribuição aceita o resultado inteiro do Fisher–Yates.
- Manter a função de embaralhar com entradas limitadas à lista de cartas e à fonte de números. Separar a ordem de entrega da ordenação visual da mão. Usar uma fonte controlada apenas na bancada de testes para repetir casos específicos. Partidas, tutorial e revanches usam a fonte normal do navegador.
- Aplicar as trocas só depois de concluir a distribuição. Um visual de baralho sendo embaralhado acompanha a entrega à mesa. A animação e as escolhas dos adversários ficam fora da geração da ordem das cartas.

Referência da API de números aleatórios do navegador. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues)

## Ritmo e layout da primeira mesa

O guia do Malandro, consultado na versão `1.0.0-beta.938`, mostra o adversário antes de exigir que o jogador entenda o confronto e ensina parte da regra de chefe num encontro anterior. A adaptação para Lugar à Mesa é apresentar Lia e Beto na chegada, ensinar uma decisão de cada vez e trazer a revanche no encerramento. O retrato e o jeito de jogar dão continuidade entre as mãos. O centro da mesa conta a história da sequência em andamento. [Guia do Malandro](https://malandro.app/)

- **Mesa.** Jogada atual, quantidade a cobrir e vez no centro. Oponentes com retrato, nome, cargo e contagem de cartas. Mão do jogador na parte de baixo, com **Jogar** e **Passar** ao alcance do polegar. A seleção mantém valor e naipe legíveis quando as cartas se sobrepõem. As telas de resultado mostram a nova ordem da mesa.
- **Controles.** Tocar ou clicar alterna a seleção. No teclado, Tab percorre cartas e ações. As setas movem o foco entre cartas, e Espaço seleciona a carta em foco ao navegar pelo teclado. Na mesa, Espaço passa quando o passe está disponível, e Enter ou A confirma uma combinação válida. Em uma mão comprida, deslize para o lado ou use a roda sobre as cartas quando a página chegar ao limite da rolagem. A seleção tem sinal visual além da cor. Tentativas com valores diferentes ou quantidade incorreta recebem uma explicação junto da ação.
- **Movimento.** Uma carta selecionada sobe logo no primeiro toque. Distribuição, jogada e troca orientam o olhar para origem e destino. A passagem de turno e a leitura da mesa seguem após confirmar a ação. Com movimento reduzido, os mesmos eventos aparecem com destaque e texto, com deslocamentos reduzidos. [Guia de animações CSS](https://web.dev/articles/animations-guide)
- **Implementação recomendada.** Regras em TypeScript com estado testável e independente do desenho. Mesa em HTML e CSS, com cartas que recebem foco e controles nativos. Web Animations API é candidata para a distribuição e a troca quando houver necessidade de coordenar ou cancelar uma fila de animações. Phosphor pode fornecer os ícones utilitários. O desenho dos personagens, os cargos, as cartas e o cenário dão a identidade do jogo. [Web Animations API](https://developer.mozilla.org/en-US/docs/Web/API/Element/animate) · [Phosphor](https://phosphoricons.com/)

## Critérios de aceite para a primeira mesa jogável

| Caso | Resultado esperado |
| --- | --- |
| Distribuir para três e para sete | Quantidades iguais às da tabela. Cada carta física tem um único lugar. A sequência de entrega segue a ordem produzida pelo embaralhamento. |
| Distribuir uma mão com várias cartas baixas ou três Ases | A mão vai à mesa como saiu. O mesmo vale em qualquer dificuldade, no tutorial e na revanche. |
| Misturar dois baralhos e selecionar cinco cartas de um valor | As cópias são distintas, e a seleção de cinco é recusada. Um grupo válido de até quatro pode ser jogado na vez. |
| Cobrir um par de 8 | Aceita um par de valor maior e preserva a vez diante de um par de 8, de uma trinca ou de valores misturados. |
| Jogar um Ás ou um grupo de Ases | A sequência termina sem pedir passes. Se quem jogou ainda tem cartas, essa pessoa abre. Se bateu, abre o próximo lugar com cartas. |
| Passar quando ainda seria possível cobrir | A pessoa espera a sequência seguinte. Todos que ainda têm cartas recuperam a vez na reabertura. |
| Bater com a última jogada da sequência | A jogada pode ser coberta. Se ninguém cobrir, abre o próximo lugar com cartas depois de quem bateu. |
| Restar uma única pessoa com cartas | Classificação completa imediata, com a pessoa restante em último. |
| Trocar entre cargos de sete lugares | Há trocas de 2, 2 e 1 cartas. O Neutro não recebe nem cede cartas por cargo. A devolução pode preservar um par, e cada pessoa mantém a própria quantidade. |
| Abrir depois da troca | O Presidente da mão anterior joga primeiro, independentemente de quem distribuiu. Na primeira mão da mesa, abre o primeiro lugar que recebeu cartas. |
| Pedir revanche | A mesma mesa começa outra fase a partir da primeira mão, entrega todas as cartas de novo e volta a atribuir cargos após a nova classificação. |
| Jogar no celular | Uma pessoa encontra a vez, seleciona e corrige um grupo, confirma a jogada e identifica quem abre a próxima sequência. O layout é conferido com a quantidade máxima de cartas prevista para cada mesa, incluindo as 18 cartas da mesa de seis. |

### Simulação do regulamento inicial

Um script temporário de referência executou 15.000 distribuições e 1.000 mãos completas nas configurações de três a sete lugares. Conferiu cartas únicas, quantidade por lugar, conservação nas trocas, reabertura quando a última pessoa a jogar já tinha batido e encerramento com uma classificação completa. Entre as distribuições observadas houve mãos sem Reis, Ases ou 2 e mãos com trincas de 4, 7, Reis e Ases. Os testes do projeto cobrem a força das cartas e a abertura pelo Presidente na beta 0.002.

### Decisões para revisar no playtest

As escolhas desta versão são a ordem de 2 a Ás, sem coringas, a cobertura por grupos do mesmo tamanho, o passe até o fim da sequência, a abertura pelo Presidente nas mãos com troca e a fase de três mãos com uma vitória para avançar. A troca de duas cartas mais fortes também vale para o Pobre, e a de uma carta mais forte vale para o Apertado. A devolução sai das cartas originais de quem recebeu a vantagem. Uma mão ativa salva na beta 0.001 termina com as regras daquela versão. Os resultados e as mesas liberadas acompanham o jogador para a próxima mão.

O primeiro risco a observar é se a troca de duas cartas faz a liderança se repetir demais em mesas pequenas. O primeiro playtest deve observar se a pessoa entende a troca e tenta uma estratégia diferente na mão seguinte. Se a liderança pesar demais, vale comparar uma variante de troca com a mesa clássica. Em ambas, as cartas sempre saem do embaralhamento completo.

Referência de regras tradicionais e variantes consultada. A versão básica do Pagat permite voltar depois de passar, então esse comportamento merece um teste separado se o passe até o fim da sequência ficar punitivo em mesas pequenas. [Pagat](https://www.pagat.com/climbing/president.html)
