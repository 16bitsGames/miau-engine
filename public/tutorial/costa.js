export const shots='map sea road sector finish spawn manual cpu light player hud events start race'.split(' ');
export const eventParts={11:'scene'};
export const notes={
  "1": "Mar de jade   X/Y/Z  0, 0, 0    × 21, 1, 21\nHotel Miramar   −64, 0, 25   Y↻ 90°",
  "2": "Riviera · setor 1   X −45   Y 0   Z 0\n#354058   ±5.4   →   ±6.1   →   ±7.55",
  "3": "X / Z\n01  (-45, -19)     11  (24, 11)\n02  (-42, -36)     12  (17, 23)\n03  (-31, -47)     13  (20, 40)\n04  (-11, -49)     14  (12, 52)\n05  (8, -41)       15  (-6, 55)\n06  (24, -43)      16  (-23, 48)\n07  (42, -39)      17  (-39, 42)\n08  (52, -24)      18  (-45, 28)\n09  (51, -8)       19  (-45, 14)\n10  (41, 5)        20  (-45, 0)",
  "4": "20   (−45, 0, 0)   •   2 × 20",
  "5": "X −44   Y 0   Z 10    × 0.01",
  "6": "Sol GT   (−45.9, 0.045, 10)   Y↻ 180°\n32   /   14   /   2.15   /   15.1   /   0.33",
  "7": "X / Z                  CPU\nOnda   (−42, 6)         23\nRubi   (−48.2, 5)       20\nÍris   (−44, 15)        17",
  "8": "#89daf9   ☀ #fff1ce   2.55   /   1.82   /   146",
  "11": "Start → 100% → 0 s → E / K / W / A / D",
  "13": "E → K → 3 · 2 · 1 → W"
};
export const lessons={};
lessons['en']=[
  ["Learn","Build Costa Veloz","Open in editor","Back","Next","Play","Enlarge"],
  ["Build the Grand Prix","Open the example in another tab and save a renamed copy. Rebuild the race using the parts in that copy.","Find the sea, Riviera meshes, numbered sectors and four cars in the object list."],
  ["Shape the coast","Select Mar de jade. Set X and Z scale to 21 and keep Y at 1.","Place Hotel Miramar on an island beside the straight. Duplicate hotels and palms outside the bends."],
  ["Lay the road","Select Riviera · setor 1. Each mesh includes asphalt, curbs and rails. Keep scale 1 and rotation zero.","Place each segment at the previous checkpoint in the next table. Segment 1 runs from the finish to checkpoint 1."],
  ["Trace the racing line","Add a race point to an Empty object. Set radius 7, require a vehicle and set the first countdown to 3 seconds.","Duplicate to make 20 points at Y 0. Assign the order and X/Z pairs below. The CPU follows these points."],
  ["Close the loop","Select Setor 20 under the arch. Mark it as the finish and set 2 laps.","Leave finish off elsewhere. If a lap fails to register, check for duplicate numbers or misplaced gates."],
  ["Place the driver","Move the spawn point beside Sol GT using the coordinates below.","Leave a clear gap. The drive prompt should appear as soon as you test."],
  ["Tune Sol GT","Add a drivable vehicle component to the yellow car. Choose Manual, top speed 32, acceleration 14 and steering 2.15.","Set barrier width to 15.1 and seat height to 0.33. The width matches the gap between the rails."],
  ["Set up the rivals","Give the other cars the same component, Y rotation 180° and height 0.045. Choose CPU and set the speeds below.","Test solo for automated rivals. Multiplayer rooms make these cars available to human drivers."],
  ["Light the coast","In Lighting set sky and sun colors, sunlight 2.55 and ambient light 1.82.","Enable shadows and fog with visibility 146. Check that turn arrows are visible on approach."],
  ["Choose the camera","In player properties keep the player enabled with no weapon and 100 health.","Apply third person. Check that you can see the next bend from the car."],
  ["Clear the display","Open Goals and HUD. Hide health, inventory, collectibles and points.","Apply without adding a mission. Race points handle laps and standings."],
  ["Teach the controls","In scene events add Start to the entire scene with zero delay.","Add Show message and enter “E drive · K start · W accelerate · A/D steer · Space brake”."],
  ["Check the grid","Run the game. Approach the yellow car and press E. Verify you entered Sol GT.","Before starting, check that all four cars face the arch with room between them."],
  ["Race two laps","Press K, wait for the countdown and accelerate with W. Steer with A/D and brake with Space before bends.","Cross all 20 gates in order twice. Check standings and best lap. Adjust CPU speeds to tune difficulty."]
];
lessons['pt-BR']=[
  ["Aprender","Como criar Costa Veloz","Abrir no editor","Anterior","Próximo","Jogar","Ampliar"],
  ["Monte o Grande Prêmio","Abra o exemplo em outra aba e salve uma cópia com outro nome. Use as peças da cópia para reconstruir a corrida.","Na lista de objetos, localize o mar, as peças Riviera, os setores numerados e os quatro carros."],
  ["Desenhe a orla","Selecione Mar de jade. Aumente a escala em X e Z para 21 e mantenha Y em 1.","Posicione o Hotel Miramar sobre uma ilha na lateral da reta. Duplique hotéis e palmeiras fora das curvas."],
  ["Monte a pista","Selecione Riviera · setor 1. Cada trecho já tem asfalto, zebras e barreiras modelados. Mantenha a escala 1 e o giro zero.","Encaixe o início de cada trecho no ponto anterior da tabela seguinte. O trecho 1 começa na chegada e termina no ponto 1."],
  ["Marque o percurso","Em um Vazio, adicione Ponto de corrida. Use raio 7, exija veículo e configure 3 segundos de contagem no primeiro ponto.","Duplique até ter 20 pontos em Y 0. Atribua a cada um a ordem e o par X/Z abaixo. São eles que guiam a CPU."],
  ["Feche o circuito","Selecione Setor 20, o Vazio sob o arco. Marque Linha de chegada e defina 2 voltas.","Deixe a chegada desmarcada nos demais setores. Se a volta não contar, procure números repetidos ou pontos fora da pista."],
  ["Posicione o piloto","Mova o Ponto inicial para as coordenadas abaixo, ao lado do Sol GT.","Deixe a saída livre. Ao testar, deve aparecer a opção de dirigir sem precisar caminhar."],
  ["Configure o Sol GT","Adicione Veículo dirigível ao carro amarelo. Escolha Manual, velocidade máxima 32, aceleração 14 e direção 2,15.","Use largura entre barreiras 15,1 e assento 0,33. A largura acompanha a distância entre as duas bordas da pista."],
  ["Prepare os adversários","Repita o componente nos outros carros, com giro Y de 180° e altura 0,045. Selecione CPU e use as velocidades abaixo.","Teste sozinho para ver os rivais automáticos. Em salas multiplayer, esses carros ficam disponíveis para outros pilotos."],
  ["Ilumine a costa","Em Iluminação, ajuste as cores do céu e do sol. Defina luz solar 2,55 e ambiente 1,82.","Ative sombras e neblina com visibilidade 146. Confira se ainda enxerga as setas antes das curvas."],
  ["Escolha a câmera","Nas propriedades do jogador, mantenha o jogador ativo, sem arma e com 100 de vida.","Selecione terceira pessoa e aplique. Ao entrar no carro, confira se a câmera mostra a próxima curva."],
  ["Limpe a tela","Abra Objetivos e HUD. Desligue vida, inventário, coletáveis e pontos.","Aplique sem criar uma missão. Os pontos de corrida controlam as voltas e a classificação."],
  ["Ensine os controles","Abra Eventos da cena e crie um evento Start para a cena inteira. Deixe o atraso em zero.","Adicione Mostrar mensagem e escreva “E para pilotar · K para largar · W acelera · A/D vira · Espaço freia”."],
  ["Confira o grid","Clique em Testar jogo. Aproxime-se do amarelo e pressione E. Confira se entrou no Sol GT.","Antes da largada, verifique se os quatro carros estão separados e apontando para o arco."],
  ["Dispute duas voltas","Pressione K, aguarde a contagem e acelere com W. Vire com A/D e freie com Espaço antes das curvas.","Passe pelos 20 setores em ordem, duas vezes. Confira a classificação e a melhor volta. Para ajustar a dificuldade, altere a velocidade da CPU."]
];
lessons['es']=[
  ["Aprender","Cómo crear Costa Veloz","Abrir en el editor","Anterior","Siguiente","Jugar","Ampliar"],
  ["Crea el Gran Premio","Abre el ejemplo en otra pestaña y guarda una copia con otro nombre. Reconstruye la carrera con sus piezas.","Localiza el mar, los tramos Riviera, los sectores numerados y los cuatro coches."],
  ["Dibuja la costa","Selecciona Mar de jade. Usa escala 21 en X y Z y 1 en Y.","Coloca Hotel Miramar en una isla junto a la recta. Duplica hoteles y palmeras por fuera de las curvas."],
  ["Monta la pista","Selecciona Riviera · setor 1. Cada tramo incluye asfalto, bordillos y barreras. Usa escala 1 y giro cero.","Sitúa cada tramo en el punto anterior de la siguiente tabla. El primero va desde la meta al punto 1."],
  ["Traza el recorrido","Añade un punto de carrera a un objeto vacío. Usa radio 7, exige vehículo y fija la cuenta atrás del primero en 3 segundos.","Duplica hasta tener 20 puntos en Y 0. Asigna el orden y las coordenadas X/Z indicadas. La CPU sigue estos puntos."],
  ["Cierra el circuito","Selecciona Setor 20 bajo el arco. Activa la línea de meta y fija 2 vueltas.","Deja las demás metas desactivadas. Si no cuenta una vuelta, busca números repetidos o puntos fuera de pista."],
  ["Ubica al piloto","Mueve el punto inicial junto al Sol GT con las coordenadas indicadas.","Deja espacio libre para que aparezca la opción de conducir al iniciar la prueba."],
  ["Configura el Sol GT","Añade el componente de vehículo al coche amarillo. Elige Manual, velocidad máxima 32, aceleración 14 y dirección 2,15.","Usa 15,1 de ancho entre barreras y 0,33 de altura del asiento."],
  ["Prepara a los rivales","Repite el componente con giro Y de 180° y altura 0,045. Elige CPU y asigna las velocidades indicadas.","Prueba en solitario para ver rivales automáticos. En multijugador otros pilotos pueden conducirlos."],
  ["Ilumina la costa","En Iluminación ajusta los colores del cielo y del sol, luz solar 2,55 y ambiental 1,82.","Activa sombras y niebla con visibilidad 146. Comprueba que veas las flechas antes de girar."],
  ["Elige la cámara","Mantén al jugador activo, sin arma y con 100 de vida.","Aplica tercera persona. Comprueba que se vea la próxima curva desde el coche."],
  ["Despeja la pantalla","En Objetivos y HUD oculta vida, inventario, coleccionables y puntos.","Aplica sin añadir misiones. Los puntos de carrera gestionan vueltas y posiciones."],
  ["Explica los controles","En Eventos crea un Start para toda la escena sin retraso.","Añade Mostrar mensaje con “E conducir · K salida · W acelerar · A/D girar · Espacio frenar”."],
  ["Revisa la parrilla","Prueba el juego. Pulsa E junto al coche amarillo para subir al Sol GT.","Verifica que los cuatro coches estén separados y orientados al arco."],
  ["Corre dos vueltas","Pulsa K, espera la cuenta atrás y acelera con W. Gira con A/D y frena con Espacio antes de las curvas.","Pasa dos veces por los 20 puntos en orden. Revisa la clasificación y la mejor vuelta. Ajusta la dificultad con la velocidad de la CPU."]
];
lessons['it']=[
  ["Impara","Creare Costa Veloz","Apri nell’editor","Indietro","Avanti","Gioca","Ingrandisci"],
  ["Crea il Gran Premio","Apri l’esempio in un’altra scheda e salva una copia con un nuovo nome. Ricostruisci la gara con i suoi pezzi.","Individua il mare, i tratti Riviera, i settori numerati e le quattro auto."],
  ["Disegna la costa","Seleziona Mar de jade. Imposta la scala X e Z a 21 e Y a 1.","Metti Hotel Miramar su un’isola lungo il rettilineo. Duplica hotel e palme all’esterno delle curve."],
  ["Monta la pista","Seleziona Riviera · setor 1. Ogni tratto include asfalto, cordoli e barriere. Mantieni scala 1 e rotazione zero.","Posiziona ogni tratto sul punto precedente della prossima tabella. Il primo va dal traguardo al punto 1."],
  ["Traccia il percorso","Aggiungi un punto di gara a un oggetto vuoto. Usa raggio 7, richiedi un veicolo e imposta il conto alla rovescia iniziale a 3 secondi.","Duplica fino a ottenere 20 punti a Y 0. Assegna ordine e coordinate X/Z come indicato. La CPU seguirà questi punti."],
  ["Chiudi il circuito","Seleziona Setor 20 sotto l’arco. Attiva il traguardo e imposta 2 giri.","Disattiva il traguardo altrove. Se un giro non conta, controlla numeri duplicati e punti fuori pista."],
  ["Posiziona il pilota","Sposta il punto iniziale accanto alla Sol GT alle coordinate indicate.","Lascia spazio per far apparire subito il comando di guida durante il test."],
  ["Configura la Sol GT","Aggiungi il componente veicolo all’auto gialla. Scegli Manuale, velocità massima 32, accelerazione 14 e sterzo 2,15.","Imposta la distanza fra le barriere a 15,1 e l’altezza del sedile a 0,33."],
  ["Prepara gli avversari","Ripeti il componente sulle altre auto con rotazione Y 180° e altezza 0,045. Scegli CPU e usa le velocità indicate.","Prova in solitaria per vedere gli avversari automatici. In multigiocatore le auto sono disponibili per altri piloti."],
  ["Illumina la costa","In Illuminazione scegli i colori di cielo e sole, luce solare 2,55 e ambientale 1,82.","Attiva ombre e nebbia con visibilità 146. Verifica che si vedano le frecce prima delle curve."],
  ["Scegli la visuale","Mantieni il giocatore attivo, disarmato e con 100 punti vita.","Applica la terza persona. Controlla che dall’auto si veda la curva successiva."],
  ["Libera lo schermo","In Obiettivi e HUD nascondi vita, inventario, oggetti da raccogliere e punti.","Applica senza aggiungere missioni. I punti di gara gestiscono giri e classifica."],
  ["Spiega i comandi","In Eventi aggiungi Start all’intera scena senza ritardo.","Aggiungi Mostra messaggio con “E guida · K partenza · W accelera · A/D sterza · Spazio frena”."],
  ["Controlla la griglia","Prova il gioco. Premi E vicino all’auto gialla per salire sulla Sol GT.","Verifica che le quattro auto siano distanziate e rivolte verso l’arco."],
  ["Corri due giri","Premi K, aspetta il conto alla rovescia e accelera con W. Sterza con A/D e frena con Spazio prima delle curve.","Attraversa due volte i 20 punti in ordine. Controlla classifica e miglior giro. Regola la difficoltà con la velocità della CPU."]
];
lessons['de']=[
  ["Lernen","Costa Veloz nachbauen","Im Editor öffnen","Zurück","Weiter","Spielen","Vergrößern"],
  ["Baue den Grand Prix","Öffne das Beispiel in einem neuen Tab und speichere eine Kopie unter neuem Namen. Baue das Rennen mit ihren Teilen nach.","Suche in der Objektliste das Meer, die Riviera-Abschnitte, die nummerierten Sektoren und vier Autos."],
  ["Gestalte die Küste","Wähle Mar de jade. Setze die Skalierung für X und Z auf 21 und für Y auf 1.","Platziere Hotel Miramar auf einer Insel neben der Geraden. Dupliziere Hotels und Palmen außerhalb der Kurven."],
  ["Baue die Fahrbahn","Wähle Riviera · setor 1. Jeder Abschnitt enthält Asphalt, Randsteine und Leitplanken. Behalte Skalierung 1 und Drehung 0 bei.","Platziere jeden Abschnitt am vorherigen Punkt der nächsten Tabelle. Der erste führt vom Ziel zu Punkt 1."],
  ["Lege die Strecke fest","Füge einem leeren Objekt einen Rennpunkt hinzu. Wähle Radius 7, verlange ein Fahrzeug und stelle am ersten Punkt 3 Sekunden Countdown ein.","Dupliziere ihn auf insgesamt 20 Punkte bei Y 0. Vergib Reihenfolge und X/Z-Werte wie unten. Die CPU folgt diesen Punkten."],
  ["Schließe die Runde","Wähle Setor 20 unter dem Bogen. Aktiviere die Ziellinie und stelle 2 Runden ein.","Nur dieser Punkt ist das Ziel. Fehlt eine Runde, prüfe doppelte Nummern und falsch platzierte Punkte."],
  ["Platziere den Fahrer","Verschiebe den Startpunkt mit den angegebenen Koordinaten neben den Sol GT.","Lass genug Platz, damit beim Test sofort die Aufforderung zum Einsteigen erscheint."],
  ["Stelle den Sol GT ein","Füge dem gelben Auto die Fahrzeugkomponente hinzu. Wähle Manuell, Höchstgeschwindigkeit 32, Beschleunigung 14 und Lenkempfindlichkeit 2,15.","Setze den Abstand der Leitplanken auf 15,1 und die Sitzhöhe auf 0,33."],
  ["Richte die Gegner ein","Gib den anderen Autos dieselbe Komponente, Y-Drehung 180° und Höhe 0,045. Wähle CPU und die angegebenen Geschwindigkeiten.","Teste allein gegen die CPU. Im Mehrspielermodus können andere Spieler diese Autos übernehmen."],
  ["Beleuchte die Küste","Wähle unter Beleuchtung die Farben für Himmel und Sonne, Sonnenlicht 2,55 und Umgebungslicht 1,82.","Aktiviere Schatten und Nebel mit Sichtweite 146. Prüfe, ob die Richtungspfeile rechtzeitig sichtbar sind."],
  ["Wähle die Kamera","Lass den Spieler aktiv, ohne Waffe und mit 100 Lebenspunkten.","Übernimm die Verfolgerperspektive. Prüfe vom Auto aus die Sicht auf die nächste Kurve."],
  ["Räume das HUD auf","Blende unter Ziele und HUD Leben, Inventar, Sammelobjekte und Punkte aus.","Übernimm die Änderungen ohne Mission. Die Rennpunkte bestimmen Runden und Platzierung."],
  ["Erkläre die Steuerung","Erstelle unter Ereignisse ein Start-Ereignis für die gesamte Szene ohne Verzögerung.","Füge Nachricht anzeigen hinzu und schreibe „E einsteigen · K starten · W Gas · A/D lenken · Leertaste bremsen“."],
  ["Prüfe die Startaufstellung","Teste das Spiel. Drücke neben dem gelben Auto E, um in den Sol GT einzusteigen.","Alle vier Autos sollten Abstand halten und auf den Bogen zeigen."],
  ["Fahre zwei Runden","Drücke K, warte den Countdown ab und gib mit W Gas. Lenke mit A/D und bremse vor Kurven mit der Leertaste.","Fahre zweimal durch alle 20 Punkte in Reihenfolge. Prüfe Platzierung und Bestzeit. Passe die Schwierigkeit über die CPU-Geschwindigkeit an."]
];
lessons['fr']=[
  ["Apprendre","Créer Costa Veloz","Ouvrir dans l’éditeur","Précédent","Suivant","Jouer","Agrandir"],
  ["Créez le Grand Prix","Ouvrez l’exemple dans un autre onglet et enregistrez une copie sous un autre nom. Reconstruisez la course avec ses éléments.","Repérez la mer, les tronçons Riviera, les secteurs numérotés et les quatre voitures."],
  ["Dessinez le littoral","Sélectionnez Mar de jade. Réglez l’échelle à 21 sur X et Z et à 1 sur Y.","Posez Hotel Miramar sur une île près de la ligne droite. Dupliquez hôtels et palmiers à l’extérieur des virages."],
  ["Assemblez la piste","Sélectionnez Riviera · setor 1. Chaque tronçon comprend asphalte, vibreurs et glissières. Gardez une échelle de 1 et une rotation nulle.","Placez chaque tronçon au point précédent du tableau suivant. Le premier relie l’arrivée au point 1."],
  ["Tracez la trajectoire","Ajoutez un point de course à un objet vide. Fixez le rayon à 7, exigez un véhicule et réglez le premier décompte sur 3 secondes.","Dupliquez pour obtenir 20 points à Y 0. Attribuez les numéros et coordonnées X/Z indiqués. Le CPU suit ces points."],
  ["Bouclez le circuit","Sélectionnez Setor 20 sous l’arche. Activez la ligne d’arrivée et fixez 2 tours.","Désactivez l’arrivée ailleurs. Si un tour manque, vérifiez les doublons et les points hors piste."],
  ["Placez le pilote","Déplacez le point de départ près de Sol GT aux coordonnées indiquées.","Laissez assez de place pour que la commande de conduite apparaisse dès le test."],
  ["Réglez Sol GT","Ajoutez le composant véhicule à la voiture jaune. Choisissez Manuel, vitesse maximale 32, accélération 14 et direction 2,15.","Réglez la distance entre les glissières à 15,1 et la hauteur du siège à 0,33."],
  ["Préparez les concurrents","Ajoutez le même composant aux autres voitures, rotation Y 180° et hauteur 0,045. Choisissez CPU et appliquez les vitesses indiquées.","Testez en solo pour affronter le CPU. En multijoueur, les autres pilotes peuvent prendre ces voitures."],
  ["Éclairez la côte","Dans Éclairage, choisissez les couleurs du ciel et du soleil, la lumière solaire à 2,55 et ambiante à 1,82.","Activez les ombres et le brouillard avec une visibilité de 146. Vérifiez les flèches avant les virages."],
  ["Choisissez la caméra","Gardez le joueur actif, sans arme et avec 100 points de vie.","Appliquez la vue à la troisième personne. Vérifiez que le virage suivant est visible en voiture."],
  ["Allégez l’affichage","Dans Objectifs et HUD, masquez vie, inventaire, objets à collecter et points.","Appliquez sans ajouter de mission. Les points de course gèrent les tours et le classement."],
  ["Expliquez les commandes","Dans Événements, ajoutez Start à toute la scène sans délai.","Ajoutez Afficher un message avec « E conduire · K départ · W accélérer · A/D tourner · Espace freiner »."],
  ["Vérifiez la grille","Testez le jeu. Appuyez sur E près de la voiture jaune pour entrer dans Sol GT.","Vérifiez que les quatre voitures sont espacées et orientées vers l’arche."],
  ["Faites deux tours","Appuyez sur K, attendez le décompte et accélérez avec W. Tournez avec A/D et freinez avec Espace avant les virages.","Passez deux fois les 20 points dans l’ordre. Vérifiez le classement et le meilleur tour. Ajustez la difficulté avec la vitesse du CPU."]
];
lessons['zh-CN']=[
  ["学习","制作 Costa Veloz","在编辑器中打开","上一步","下一步","开始游戏","放大"],
  ["制作大奖赛","在新标签页打开示例，换个名字保存副本。用副本中的零件重新搭建比赛。","在对象列表中找到海面、Riviera 路段、编号赛段和四辆赛车。"],
  ["布置海岸","选择 Mar de jade，将 X 和 Z 缩放设为 21，Y 保持为 1。","把 Hotel Miramar 放在直道旁的小岛上。在弯道外侧复制酒店和棕榈树。"],
  ["拼接赛道","选择 Riviera · setor 1。每段模型都包含沥青路面、路肩和护栏。缩放保持为 1，旋转为 0。","按下一步的表格，把每段起点放在前一个检查点。第一段从终点线通往第 1 点。"],
  ["标记行车路线","给空对象添加竞速检查点组件。半径设为 7，要求驾驶车辆，在第一个点设置 3 秒倒计时。","复制到共 20 个点，Y 均为 0。按下表填写顺序和 X/Z 坐标。CPU 将沿这些点行驶。"],
  ["闭合赛道","选择拱门下的 Setor 20。勾选终点线，圈数设为 2。","其他点不要勾选终点线。如果圈数不增加，检查编号是否重复或检查点是否偏离道路。"],
  ["放置车手","按下方坐标将出生点移到 Sol GT 旁边。","留出空位，测试时应立即看到驾驶提示。"],
  ["调校 Sol GT","给黄色赛车添加可驾驶车辆组件。选择手动，最高速度 32，加速度 14，转向灵敏度 2.15。","护栏间距设为 15.1，座椅高度设为 0.33。"],
  ["设置对手","给其他赛车添加相同组件，绕 Y 轴旋转 180°，高度设为 0.045。选择 CPU，填入下方速度。","单人测试时由电脑驾驶。在多人房间中，其他玩家可以驾驶这些车。"],
  ["照亮海岸","在光照设置中选择天空和太阳的颜色，将日光强度设为 2.55，环境光设为 1.82。","开启阴影和雾，可见距离设为 146。检查入弯前能否看清箭头。"],
  ["选择视角","在玩家属性中启用玩家，不装备武器，生命值设为 100。","选择第三人称并应用。上车后检查能否看见下一个弯道。"],
  ["精简界面","打开目标和 HUD，隐藏生命值、背包、收集物和分数。","直接应用，无需添加任务。竞速检查点会记录圈数和名次。"],
  ["说明操作","在场景事件中添加作用于整个场景的 Start 事件，延迟设为 0。","添加显示消息动作，输入“E 上车 · K 发车 · W 加速 · A/D 转向 · 空格刹车”。"],
  ["检查发车位","测试游戏，在黄色赛车旁按 E，确认进入 Sol GT。","确认四辆车之间留有空隙，车头都朝向拱门。"],
  ["跑完两圈","按 K，倒计时结束后按 W 加速。用 A/D 转向，入弯前按空格刹车。","每圈按顺序通过 20 个点，跑完两圈后查看排名和最快圈速。修改 CPU 速度即可调整难度。"]
];
lessons['ja']=[
  ["学ぶ","Costa Veloz の作り方","エディターで開く","前へ","次へ","プレイ","拡大"],
  ["グランプリを作る","別のタブでサンプルを開き、別名でコピーを保存します。コピーのパーツでレースを組み直しましょう。","一覧で海、Riviera の道路、番号付きの区間、4 台の車を探します。"],
  ["海岸を作る","Mar de jade を選び、X と Z のスケールを 21、Y を 1 にします。","直線脇の島に Hotel Miramar を置き、カーブの外側にホテルとヤシの木を複製します。"],
  ["道路をつなぐ","Riviera · setor 1 を選びます。各パーツには路面、縁石、ガードレールが含まれます。スケールは 1、回転は 0 です。","次の表で一つ前の地点に各パーツの始点を合わせます。最初の区間はゴールから地点 1 までです。"],
  ["走行ルートを設定する","空のオブジェクトにレースポイントを追加します。半径は 7、車両を必須にし、最初の地点のカウントダウンを 3 秒にします。","Y が 0 の地点を合計 20 個に複製し、下表の順番と X/Z 座標を入力します。CPU はこの順に走ります。"],
  ["コースを閉じる","アーチの下の Setor 20 を選び、ゴールラインを有効にして 2 周に設定します。","他の地点ではゴールを無効にします。周回が記録されない場合は番号の重複や位置のずれを確認します。"],
  ["ドライバーを配置する","下の座標を使って開始地点を Sol GT の隣に移します。","テスト開始時に乗車案内が出るように空間を確保します。"],
  ["Sol GT を調整する","黄色い車に運転可能な車両コンポーネントを追加します。手動を選び、最高速度 32、加速度 14、操舵感度 2.15 にします。","ガードレールの間隔は 15.1、座席の高さは 0.33 です。"],
  ["ライバルを配置する","他の車にも同じコンポーネントを追加し、Y 回転を 180°、高さを 0.045 にします。CPU を選んで下の速度を設定します。","一人でテストすると CPU が運転します。マルチプレイでは他のプレイヤーが乗れます。"],
  ["海岸を照らす","照明設定で空と太陽の色を選び、日光を 2.55、環境光を 1.82 にします。","影と霧を有効にし、視界を 146 に設定します。カーブの手前で矢印が見えるか確認します。"],
  ["カメラを選ぶ","プレイヤーを有効にし、武器なし、体力 100 にします。","三人称視点を選んで適用します。乗車後に次のカーブが見えるか確認します。"],
  ["表示を整理する","目標と HUD で体力、持ち物、収集物、得点を非表示にします。","ミッションを追加せずに適用します。周回と順位はレースポイントで管理されます。"],
  ["操作方法を伝える","シーン全体に Start イベントを追加し、遅延を 0 にします。","メッセージ表示を追加し「E 乗車 · K スタート · W 加速 · A/D ハンドル · スペース ブレーキ」と入力します。"],
  ["スタート位置を確認する","ゲームをテストし、黄色い車の横で E を押して Sol GT に乗ります。","4 台の間隔が空いていて、全車がアーチを向いているか確認します。"],
  ["2 周走る","K を押し、カウントダウン後に W で加速します。A/D で曲がり、カーブの手前でスペースを押して減速します。","20 地点を順番に通って 2 周し、順位とベストラップを確認します。CPU の速度で難易度を調整できます。"]
];
