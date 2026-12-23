// Resumos de referência para a mesa. As descrições de versão ficam no detalhe.
export const effects = {};
function group(first, labels) {
  labels.split("|").forEach((v, i) => {
    effects[first + i] = v + ".";
  });
}
group(
  1,
  "Golpes que causam dano podem fazer o alvo hesitar|Ao entrar, provoca chuva|Ao fim do turno, aumenta a Velocidade|Impede acertos críticos|Com HP cheio, sobrevive com 1 HP a um golpe fatal e evita golpes de nocaute instantâneo|Impede explosões em campo|Evita paralisia|Aumenta evasão sob tempestade de areia|Contato pode paralisar o atacante|Absorve golpes elétricos e recupera HP",
);
group(
  11,
  "Absorve golpes de Água e recupera HP|Evita atração, provocação e Intimidate|Anula os efeitos do clima enquanto está em campo|Aumenta a precisão|Evita sono|Após sofrer dano, assume o tipo do golpe|Evita envenenamento|Ao receber Fogo, absorve o golpe e fortalece seus golpes de Fogo|Evita efeitos adicionais de ataques recebidos|Evita confusão e Intimidate",
);
group(
  21,
  "Impede troca forçada|Ao entrar, reduz o Ataque dos oponentes|Impede a fuga de adversários suscetíveis|O atacante perde HP ao fazer contato|Só recebe dano direto de golpes supereficazes|Evita golpes de Terra enquanto estiver suspenso|Contato pode causar sono, veneno ou paralisia|Pode transmitir queimadura, paralisia ou veneno ao causador|Evita reduções de atributos causadas por outros|Ao sair de campo, cura condições de status",
);
group(
  31,
  "Atrai golpes elétricos de alvo único e aumenta o Ataque Especial ao absorvê-los|Dobra a chance de efeitos adicionais|Dobra a Velocidade na chuva|Dobra a Velocidade sob sol|Protege a precisão e ignora aumentos de evasão|Ao entrar, copia uma habilidade adversária compatível|Dobra o Ataque|Contato pode envenenar o atacante|Impede hesitação e Intimidate|Evita congelamento",
);
group(
  41,
  "Evita queimaduras|Prende adversários de Aço suscetíveis|Bloqueia golpes sonoros|Recupera HP a cada turno na chuva|Ao entrar, provoca tempestade de areia|Golpes adversários direcionados ao usuário gastam PP extra|Reduz pela metade o dano de Fogo e Gelo|Reduz a duração do sono|Contato pode queimar o atacante|Permite fugir de encontros selvagens",
);
group(
  51,
  "Protege a precisão e ignora aumentos de evasão|Evita redução externa do Ataque|Sem item, pode recolher um item usado ou encontrado|Descansa após um turno de ação|Aumenta o Ataque, reduzindo a precisão física|Contato pode causar atração|Com aliado Plus ou Minus, aumenta o Ataque Especial|Com aliado Plus ou Minus, aumenta o Ataque Especial|Castform muda de forma conforme o clima|Impede a remoção do item equipado por adversários",
);
group(
  61,
  "Ao fim do turno, pode curar uma condição|Com uma condição de status, aumenta o Ataque e ignora a penalidade de queimadura|Com uma condição de status, aumenta a Defesa|Drenar HP deste Pokémon causa dano a quem o drena|Com até um terço do HP, fortalece Planta|Com até um terço do HP, fortalece Fogo|Com até um terço do HP, fortalece Água|Com até um terço do HP, fortalece Inseto|Evita dano de recuo da maioria dos golpes|Ao entrar, intensifica o sol",
);
group(
  71,
  "Impede a troca de adversários suscetíveis em contato com o chão|Evita sono|Evita reduções externas dos atributos|Dobra o Ataque|Evita acertos críticos|Anula efeitos do clima em campo|Aumenta evasão durante confusão|Absorve Eletricidade e aumenta a Velocidade|Causa mais dano ao mesmo sexo e menos ao sexo oposto|Ao hesitar, aumenta a Velocidade",
);
group(
  81,
  "Aumenta evasão na neve ou granizo|Pode consumir certas frutas já com metade do HP|Ao sofrer um crítico, maximiza o Ataque|Dobra a Velocidade após perder ou consumir o item|Reduz o dano de Fogo e queimadura|Dobra mudanças de estágios dos atributos|Água e chuva curam, mas sol e Fogo prejudicam|Ao entrar, aumenta o ataque mais favorável às defesas adversárias|Fortalece socos|Recupera HP a cada turno enquanto envenenado",
);
group(
  91,
  "Amplia o bônus dos golpes do próprio tipo|Golpes de múltiplos acertos variáveis atingem o máximo|Na chuva, cura o status ao fim do turno|Sob sol, ganha Ataque Especial e perde HP por turno|Com status, aumenta a Velocidade|Converte a maioria dos golpes para Normal e aumenta sua força|Aumenta o dano de acertos críticos|Evita dano indireto|Golpes usados e recebidos ignoram a precisão|Age por último dentro da mesma prioridade",
);
group(
  101,
  "Fortalece golpes de potência até 60|Sob sol, impede novas condições de status|Ignora a maioria dos efeitos dos itens equipados|Ao atacar, ignora habilidades defensivas compatíveis|Aumenta a chance de crítico|Se cair por contato, causa dano ao atacante|Ao entrar, detecta golpes adversários perigosos|Ao entrar, identifica um dos golpes mais fortes do oponente|Ignora mudanças relevantes dos atributos do adversário no cálculo de dano|Dobra o dano de golpes pouco eficazes",
);
group(
  111,
  "Reduz em um quarto o dano supereficaz recebido|Nos cinco primeiros turnos em campo, reduz Ataque e Velocidade à metade|Normal e Lutador atingem Fantasma e Intimidate falha|Atrai golpes de Água de alvo único e aumenta o Ataque Especial ao absorvê-los|Recupera HP na neve ou granizo|Reduz em um quarto o dano supereficaz recebido|Ao entrar, provoca neve ou granizo conforme a versão|Sem item, pode recolher mel após a batalha|Ao entrar, identifica itens adversários|Fortalece golpes com recuo ou dano ao errar",
);
group(
  121,
  "Arceus assume o tipo da placa equipada|Sob sol, aumenta Ataque e Defesa Especial do lado aliado|Adversários dormindo perdem HP no fim do turno|Sem item, pode roubar o item de quem faz contato|Fortalece certos golpes em troca de seus efeitos adicionais|Impede o consumo de frutas adversárias|Inverte aumentos e reduções de estágios|Se o oponente reduzir um atributo, aumenta muito o Ataque|Com metade do HP ou menos, reduz os dois ataques pela metade|Ao sofrer um golpe, pode desabilitá-lo|Pode curar o status de um aliado no fim do turno",
);
group(
  132,
  "Reduz dano sofrido por aliados|Ao sofrer dano físico, perde Defesa e ganha Velocidade|Dobra o peso|Reduz o peso pela metade|Com HP cheio, reduz o dano recebido pela metade|Envenenado, fortalece golpes físicos|Queimado, fortalece golpes especiais|Pode recuperar uma fruta consumida, com garantia sob sol|Evita dano de golpes aliados|No fim do turno, aumenta muito um atributo e reduz outro",
);
group(
  142,
  "Evita dano climático, pós e esporos|Ao fazer contato, pode envenenar o alvo|Ao sair de campo, recupera um terço do HP máximo|Evita redução externa de Defesa|Dobra a Velocidade na areia|Reduz a precisão de golpes de status direcionados a ele|Fortalece ataques se agir por último|Entra disfarçado do último aliado apto até sofrer dano direto|Ao entrar, transforma-se no oponente|Pode atravessar substitutos e barreiras adversárias",
);
group(
  152,
  "Ao receber contato, pode passar esta habilidade ao atacante|Ao nocautear um alvo, aumenta o Ataque|Ao sofrer golpe Sombrio, aumenta o Ataque|Golpes de Inseto, Fantasma e Sombrio ou Intimidate aumentam a Velocidade|Reflete certos golpes de status|Absorve golpes de Planta e aumenta o Ataque|Dá prioridade a golpes de status, com restrição contra oponentes Sombrios|Na areia, fortalece Pedra, Terra e Aço|O atacante perde HP ao fazer contato|Darmanitan muda de forma com metade do HP ou menos",
);
group(
  162,
  "Aumenta a precisão do lado aliado|Ao atacar, ignora habilidades defensivas compatíveis|Ao atacar, ignora habilidades defensivas compatíveis|Protege o lado aliado de restrições mentais|Protege aliados de Planta contra status e reduções de atributos|Recupera HP adicional ao comer uma fruta|Antes de agir, assume o tipo do golpe, uma vez por entrada na geração IX|Dobra a Defesa contra dano físico|Sem item, pode roubar o item do alvo atingido|Bloqueia golpes de bola e bomba",
);
group(
  172,
  "Quando o oponente reduz um atributo, aumenta muito o Ataque Especial|Fortalece mordidas|Converte golpes Normais em Gelo e os fortalece|Impede sono no lado aliado|Aegislash muda de postura conforme a ação|Com HP cheio, dá prioridade aos golpes Voadores|Fortalece pulsos e auras|Em campo gramado, aumenta a Defesa|Passa seu item a um aliado que consumiu o dele|Fortalece golpes de contato",
);
group(
  182,
  "Converte golpes Normais em Fada e os fortalece|Contato reduz a Velocidade do atacante|Converte golpes Normais em Voador e os fortalece|Repete ataques compatíveis com força reduzida|Fortalece golpes Sombrios em campo|Fortalece golpes de Fada em campo|Inverte os efeitos de Dark Aura e Fairy Aura|Chuva extrema impede ataques de Fogo|Sol extremo impede ataques de Água|Ventos fortes removem fraquezas do tipo Voador",
);
group(
  192,
  "Ao ser atingido, aumenta a Defesa|Ao cair para metade do HP ou menos, recua ou foge|Ao cair para metade do HP ou menos, realiza uma troca de emergência|Quando atingido por Água, aumenta muito a Defesa|Garante críticos contra alvos envenenados|Minior perde a proteção da carapaça com metade do HP ou menos|Dobra o dano contra alvos que acabaram de entrar por troca|Fortalece Água, reduz dano de Fogo e evita queimadura|Fortalece golpes de Aço|Ao cair para metade do HP ou menos por um golpe, aumenta o Ataque Especial",
);
group(
  202,
  "Dobra a Velocidade na neve ou granizo|Ataca sem fazer contato|Converte golpes sonoros em Água|Dá prioridade a golpes de cura compatíveis|Converte golpes Normais em Elétrico e os fortalece|Dobra a Velocidade no campo elétrico|Wishiwashi forma um cardume a partir do nível 20 com mais de um quarto do HP|O disfarce intercepta o primeiro ataque direto|Ao nocautear um alvo, Greninja recebe bônus conforme a geração|Zygarde muda para a forma completa com metade do HP ou menos",
);
group(
  212,
  "Permite envenenar inclusive Aço e Veneno|Age como se estivesse dormindo, sem perder a ação|Bloqueia golpes prioritários adversários dirigidos ao lado aliado|Ao cair por golpe direto, devolve o HP perdido no último ataque|Copia danças executadas em campo|Fortalece golpes especiais dos aliados|Reduz dano por contato à metade e dobra o dano de Fogo|Bloqueia golpes prioritários contra o lado aliado|Quando alguém cai em campo, aumenta o Ataque Especial|Contato reduz a Velocidade do atacante",
);
group(
  222,
  "Herda a habilidade compatível de um aliado derrotado|Herda a habilidade compatível de um aliado derrotado|Ao nocautear um alvo, aumenta o maior atributo elegível|Silvally assume o tipo da memória equipada|Ao entrar, ativa campo elétrico|Ao entrar, ativa campo psíquico|Ao entrar, ativa campo de névoa|Ao entrar, ativa campo gramado|Evita reduções externas de atributos|Com HP cheio, reduz pela metade o dano recebido",
);
group(
  232,
  "Reduz em um quarto o dano supereficaz recebido|Fortalece ataques supereficazes|Ao entrar, aumenta o Ataque, uma vez por batalha na geração IX|Ao entrar, aumenta a Defesa, uma vez por batalha na geração IX|Assume o tipo do golpe, uma vez por entrada na geração IX|Sem item, recupera a primeira bola que falhar|Ao sofrer dano, reduz a Velocidade dos demais em campo|Ignora efeitos que redirecionam ataques|Reflete reduções de atributos provocadas por oponentes|Após Surf ou Dive, pode contra-atacar com a presa carregada",
);
group(
  242,
  "Ignora efeitos que redirecionam ataques|Ao receber Água ou Fogo, aumenta drasticamente a Velocidade|Fortalece golpes sonoros e reduz o dano sonoro recebido|Ao ser atingido, provoca tempestade de areia|Reduz pela metade o dano de golpes especiais|Dobra os efeitos de frutas compatíveis|A cabeça de gelo intercepta um ataque físico e pode voltar com neve|Fortalece os ataques dos aliados|Assume o tipo do terreno ativo|Ao entrar, remove barreiras como Reflect e Light Screen dos dois lados",
);
group(
  252,
  "Fortalece golpes de Aço do lado aliado|Ao receber contato, inicia contagem de nocaute dos dois envolvidos|Troca habilidades compatíveis com quem faz contato|Aumenta o Ataque e restringe a escolha a um único golpe|Suprime outras habilidades compatíveis enquanto em campo|Protege o lado aliado de envenenamento|Morpeko alterna de forma a cada turno|Pode antecipar um golpe ofensivo dentro da própria prioridade|Golpes de contato atravessam proteções comuns|Ao entrar, zera mudanças de atributos dos aliados",
);
group(
  262,
  "Fortalece golpes elétricos|Fortalece golpes de Dragão|Ao nocautear um alvo, aumenta o Ataque|Ao nocautear um alvo, aumenta o Ataque Especial|Impede frutas adversárias e ganha Ataque ao nocautear|Impede frutas adversárias e ganha Ataque Especial ao nocautear|Contato pode substituir a habilidade do atacante por esta|Ao ser atingido, ativa campo gramado|Evita queimadura e aumenta o Ataque ao receber Fogo|Ao cair para metade do HP, aumenta os ataques e a Velocidade e reduz as defesas",
);
group(
  272,
  "Evita condições de status e reduz dano de Fantasma|Absorve Fogo e aumenta muito a Defesa|Absorve golpes de vento e aumenta o Ataque com vento ou Tailwind aliado|Intimidate aumenta o Ataque e trocas forçadas falham|Fortalece golpes de Pedra|Golpes de vento ou Tailwind aliado carregam o próximo golpe elétrico|Palafin muda para a forma herói após sair de campo|Tatsugiri entra na boca de Dondozo aliado e eleva seus atributos|Ao sofrer dano, carrega o próximo golpe elétrico|Sob sol ou com Booster Energy, aumenta o maior atributo elegível",
);
group(
  282,
  "Em campo elétrico ou com Booster Energy, aumenta o maior atributo elegível|Bloqueia a maioria dos golpes de status de outros Pokémon|Reduz o Ataque Especial dos demais em campo|Reduz a Defesa dos demais em campo|Reduz o Ataque dos demais em campo|Reduz a Defesa Especial dos demais em campo|Ao entrar, traz sol e recebe bônus de Ataque sob sol|Ao entrar, ativa campo elétrico e ganha Ataque Especial nesse terreno|Copia aumentos de atributos dos oponentes|Volta a aplicar o efeito de uma fruta no fim do turno seguinte",
);
group(
  292,
  "Fortalece golpes de corte|Ao entrar, ganha poder pelos aliados já derrotados|Ao entrar, copia estágios de atributos do aliado|Ao sofrer dano físico, espalha Toxic Spikes no lado adversário|Bloqueia golpes prioritários contra o lado aliado|Absorve Terra e recupera HP|Golpes de status agem por último na prioridade e ignoram habilidades compatíveis|Normal e Lutador atingem Fantasma, protege precisão e ignora evasão extra|Na primeira entrada, reduz a evasão adversária|Ao entrar, recupera HP de um aliado",
);
group(
  302,
  "Ao atingir um alvo, pode causar envenenamento grave|Ao teracristalizar, Ogerpon recebe um bônus conforme a máscara|Ao entrar, Terapagos muda para a forma Terastal|Com HP cheio, torna pouco eficaz o golpe recebido|Ao mudar para a forma Stellar, remove clima e terreno|Ao envenenar um alvo com um golpe, também causa confusão|Golpes de contato podem atravessar proteções|Converte golpes Normais em Dragão e dá bônus de 20%|Executa golpes como se estivesse sob sol intenso|Ao sofrer dano de um golpe, queima o atacante",
);
group(
  312,
  "Evita Terra e certas armadilhas no solo e aumenta o maior atributo ao nocautear|Fortalece Fogo em 50%|Reduz pela metade o dano por contato|Ao entrar, aumenta em um estágio o Ataque Especial",
);
