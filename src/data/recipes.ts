// Quantités pour une personne, en grammes de produit cru (sauf mention). Les
// calories et macros ne sont jamais saisies ici : elles sont calculées à partir
// des aliments, voir lib/recipes.ts.

export type Slot = 'matin' | 'midi' | 'collation' | 'soir'

export interface Recipe {
  id: string
  n: string
  d: string
  s: Slot[]
  /** minutes, repos non compris */
  t: number
  /** 1 économique, 2 moyen, 3 plus cher */
  b: 1 | 2 | 3
  i: [food: string, grams: number][]
  e: string[]
  /** étiquettes : avant, apres (séance), froid, batch, four, leger, emporter, repos */
  k?: string[]
  /** astuce */
  x?: string
  /** mois où le plat est de saison, bornes incluses */
  m?: [number, number]
}

const M: Slot[] = ['matin']
const R: Slot[] = ['midi', 'soir']
const C: Slot[] = ['collation']

export const RECIPES: Recipe[] = [
  // Petits-déjeuners
  {
    id: 'porridge-banane', n: 'Porridge banane cacahuète', d: 'Crémeux, rassasiant toute la matinée', s: M, t: 8, b: 1,
    i: [['avoine', 60], ['lait', 250], ['banane', 100], ['beurre-cacahuete', 15], ['cannelle', 1]],
    e: ['Verse les flocons et le lait dans une casserole. Chauffe 5 minutes à feu moyen en remuant, jusqu’à ce que ça épaississe.', 'Coupe la banane en rondelles.', 'Sers dans un bol avec la banane, le beurre de cacahuète et la cannelle.'],
    k: ['avant'], x: 'Au micro-ondes, 2 minutes 30 dans un grand bol suffisent.',
  },
  {
    id: 'skyr-granola', n: 'Skyr, granola et myrtilles', d: 'Frais et croquant, sans cuisson', s: ['matin', 'collation'], t: 3, b: 2,
    i: [['skyr', 250], ['granola', 45], ['myrtilles', 100], ['miel', 8]],
    e: ['Verse le skyr dans un bol.', 'Ajoute le granola et les myrtilles.', 'Termine avec le miel.'],
    k: ['apres', 'froid'], x: 'Les myrtilles surgelées marchent aussi : sors-les 10 minutes avant.',
  },
  {
    id: 'oeufs-avocat', n: 'Œufs brouillés et avocat', d: 'Sur du pain complet grillé', s: ['matin', 'midi'], t: 10, b: 2,
    i: [['oeuf', 150], ['avocat', 70], ['pain-complet', 80], ['beurre', 5], ['citron', 5], ['ciboulette', 3]],
    e: ['Fais griller le pain. Écrase l’avocat avec le citron, sale et poivre.', 'Bats les œufs. Fais fondre le beurre à feu doux et cuis-les 2 à 3 minutes en remuant sans arrêt.', 'Retire du feu quand ils sont encore crémeux.', 'Tartine l’avocat, ajoute les œufs et la ciboulette.'],
  },
  {
    id: 'pancakes-proteines', n: 'Pancakes protéinés', d: 'Banane, avoine et skyr', s: M, t: 15, b: 1,
    i: [['avoine', 60], ['banane', 100], ['oeuf', 100], ['skyr', 100], ['myrtilles', 60], ['sirop-erable', 10], ['huile-colza', 4]],
    e: ['Mixe l’avoine, la banane, les œufs et la moitié du skyr. Laisse reposer 5 minutes.', 'Chauffe une poêle légèrement huilée à feu moyen.', 'Verse de petites louches. Retourne quand des bulles apparaissent, environ 2 minutes par face.', 'Sers avec le reste du skyr, les myrtilles et le sirop d’érable.'],
    k: ['apres'],
  },
  {
    id: 'overnight-pomme', n: 'Overnight oats pomme cannelle', d: 'À préparer la veille en 5 minutes', s: M, t: 5, b: 1,
    i: [['avoine', 60], ['yaourt-grec', 120], ['lait', 100], ['pomme', 100], ['chia', 8], ['amandes', 10], ['cannelle', 1]],
    e: ['Râpe la moitié de la pomme dans un bocal.', 'Ajoute l’avoine, le chia, le yaourt, le lait et la cannelle. Mélange.', 'Laisse au frigo toute la nuit.', 'Le matin, ajoute le reste de pomme en dés et les amandes.'],
    k: ['froid', 'batch', 'emporter', 'repos'], x: 'Se garde 3 jours au frigo : prépares-en plusieurs d’un coup.',
  },
  {
    id: 'tartines-ricotta', n: 'Tartines ricotta, fraises et miel', d: 'Douces et fraîches', s: ['matin', 'collation'], t: 5, b: 2,
    i: [['pain-complet', 80], ['ricotta', 100], ['fraises', 120], ['miel', 10], ['pistaches', 10]],
    e: ['Fais griller le pain.', 'Tartine la ricotta.', 'Ajoute les fraises en lamelles, le miel et les pistaches concassées.'],
    m: [4, 8], x: 'Hors saison, remplace les fraises par une poire.',
  },
  {
    id: 'omelette-epinards', n: 'Omelette feta épinards', d: 'Prête en dix minutes', s: ['matin', 'midi', 'soir'], t: 10, b: 1,
    i: [['oeuf', 150], ['epinards', 80], ['feta', 30], ['pain-complet', 60], ['huile-olive', 5]],
    e: ['Fais tomber les épinards 2 minutes dans l’huile, à feu vif.', 'Bats les œufs, poivre, et verse-les sur les épinards.', 'Émiette la feta dessus. Cuis 3 minutes à feu moyen.', 'Plie l’omelette et sers avec le pain.'],
  },
  {
    id: 'smoothie-rouge', n: 'Smoothie bowl fruits rouges', d: 'Épais, à manger à la cuillère', s: ['matin', 'collation'], t: 5, b: 2,
    i: [['banane', 120], ['fruits-rouges', 120], ['skyr', 150], ['lait', 100], ['granola', 30]],
    e: ['Mixe la banane, les fruits rouges encore surgelés, le skyr et le lait.', 'Verse dans un bol.', 'Ajoute le granola au dernier moment.'],
    k: ['avant', 'froid'], x: 'Avec 100 ml de lait en plus, tu le bois à la paille.',
  },
  {
    id: 'chia-mangue', n: 'Chia pudding à la mangue', d: 'Végétal, prêt au réveil', s: ['matin', 'collation'], t: 5, b: 2,
    i: [['chia', 35], ['boisson-soja', 250], ['mangue', 130], ['coco-rapee', 8], ['sirop-erable', 10]],
    e: ['Mélange le chia, la boisson soja et le sirop. Remue encore après 10 minutes.', 'Laisse au frigo au moins 4 heures.', 'Ajoute la mangue en dés et la coco râpée.'],
    k: ['froid', 'batch', 'emporter', 'repos'],
  },
  {
    id: 'toast-saumon', n: 'Toasts saumon fumé et œuf', d: 'Pain de seigle, fromage frais, aneth', s: ['matin', 'midi'], t: 10, b: 3,
    i: [['pain-seigle', 80], ['saumon-fume', 70], ['fromage-frais', 30], ['oeuf', 50], ['concombre', 60], ['aneth', 2], ['citron', 5]],
    e: ['Cuis l’œuf 6 minutes dans l’eau bouillante, passe-le sous l’eau froide et écale-le.', 'Fais griller le pain et tartine le fromage frais.', 'Ajoute le concombre, le saumon et l’œuf coupé en deux.', 'Termine avec l’aneth, le citron et du poivre.'],
  },
  {
    id: 'tofu-brouille', n: 'Tofu brouillé aux tomates', d: 'La version végétale des œufs', s: ['matin', 'midi'], t: 12, b: 1,
    i: [['tofu', 150], ['tomates-cerises', 120], ['pain-complet', 80], ['oignon', 30], ['huile-olive', 8], ['curcuma', 1], ['ciboulette', 3]],
    e: ['Fais revenir l’oignon 3 minutes dans l’huile.', 'Émiette le tofu à la main, ajoute-le avec le curcuma. Cuis 5 minutes.', 'Ajoute les tomates coupées en deux, 2 minutes de plus. Sale et poivre.', 'Sers sur le pain grillé avec la ciboulette.'],
  },
  {
    id: 'burrito-matin', n: 'Burrito du matin', d: 'Œufs, haricots noirs et fromage fondu', s: ['matin', 'midi'], t: 10, b: 1,
    i: [['tortilla-complete', 60], ['oeuf', 100], ['haricots-noirs', 70], ['emmental', 15], ['tomate', 60], ['huile-colza', 3], ['coriandre', 3]],
    e: ['Rince les haricots et réchauffe-les 2 minutes dans une poêle huilée.', 'Ajoute les œufs battus et remue 2 minutes.', 'Garnis la tortilla avec les œufs, le fromage, la tomate en dés et la coriandre.', 'Roule serré et dore le burrito 1 minute de chaque côté.'],
    k: ['emporter'],
  },
  {
    id: 'pain-perdu', n: 'Pain perdu aux fruits rouges', d: 'Pour finir le pain de la veille', s: M, t: 12, b: 1,
    i: [['pain-complet', 80], ['oeuf', 50], ['lait', 80], ['skyr', 100], ['fruits-rouges', 80], ['sirop-erable', 10], ['beurre', 5], ['cannelle', 1]],
    e: ['Bats l’œuf avec le lait et la cannelle.', 'Trempe le pain 30 secondes de chaque côté.', 'Dore-le dans le beurre, 3 minutes par face.', 'Sers avec le skyr, les fruits rouges réchauffés et le sirop d’érable.'],
  },

  {
    id: 'porridge-poire', n: 'Porridge poire, chocolat et noisettes', d: 'Fondant, avec du vrai chocolat', s: M, t: 10, b: 1,
    i: [['avoine', 60], ['lait', 250], ['poire', 120], ['chocolat-noir', 10], ['noisettes', 10]],
    e: ['Coupe la poire en dés.', 'Chauffe l’avoine et le lait 5 minutes à feu moyen dans une casserole, en remuant.', 'Ajoute la moitié de la poire et cuis encore 2 minutes.', 'Sers avec le reste de poire, le chocolat râpé et les noisettes concassées.'],
    k: ['avant'], m: [9, 3], x: 'Poire trop ferme ? Fais-la dorer 3 minutes à la poêle avant.',
  },
  {
    id: 'porridge-coco', n: 'Porridge coco et mangue', d: 'Crémeux, sans lait de vache', s: M, t: 10, b: 2,
    i: [['avoine', 60], ['boisson-soja', 250], ['mangue', 120], ['puree-amande', 10], ['coco-rapee', 8]],
    e: ['Fais dorer la coco râpée 2 minutes à sec dans une casserole, puis réserve-la.', 'Verse l’avoine et la boisson soja dans la casserole. Chauffe 5 minutes à feu moyen en remuant.', 'Ajoute la purée d’amande hors du feu.', 'Sers avec la mangue en dés et la coco.'],
    k: ['avant'],
  },
  {
    id: 'bircher-framboise', n: 'Bircher framboise et cacao', d: 'Prêt au réveil, il suffit de l’ouvrir', s: M, t: 5, b: 2,
    i: [['avoine', 55], ['skyr', 150], ['lait', 120], ['framboises', 100], ['chia', 8], ['cacao', 6], ['miel', 10]],
    e: ['Mélange l’avoine, le chia, le cacao, le skyr, le lait et le miel dans un bocal.', 'Écrase la moitié des framboises et mélange-les au reste.', 'Laisse au frigo toute la nuit.', 'Le matin, ajoute le reste des framboises.'],
    k: ['froid', 'batch', 'emporter', 'repos'], x: 'Les framboises surgelées dégèlent toutes seules pendant la nuit.',
  },
  {
    id: 'crepes-sarrasin', n: 'Crêpes de sarrasin, fromage blanc et banane', d: 'Moelleuses et sans gluten', s: M, t: 15, b: 1,
    i: [['farine-sarrasin', 50], ['oeuf', 50], ['lait', 130], ['fromage-blanc', 100], ['banane', 100], ['miel', 8], ['huile-colza', 4]],
    e: ['Fouette la farine, l’œuf, le lait et une pincée de sel jusqu’à obtenir une pâte fluide.', 'Chauffe une poêle légèrement huilée à feu vif. Verse une louche de pâte et cuis 1 minute par face. Recommence avec le reste.', 'Garnis de fromage blanc et de rondelles de banane, puis ajoute le miel.'],
    k: ['avant'],
  },
  {
    id: 'croque-dinde', n: 'Croque dinde et comté', d: 'À la poêle, sans allumer le four', s: ['matin', 'midi'], t: 10, b: 1,
    i: [['pain-mie-complet', 70], ['blanc-dinde', 60], ['comte', 30], ['tomate', 100], ['moutarde', 5], ['beurre', 5]],
    e: ['Tartine le pain de moutarde. Garnis de dinde et de comté en fines tranches, puis referme.', 'Fais fondre le beurre dans une poêle à feu doux.', 'Dore le croque 3 minutes par face en appuyant avec une spatule, jusqu’à ce que le fromage coule.', 'Sers avec la tomate en rondelles.'],
    k: ['apres'],
  },
  {
    id: 'bagel-saumon', n: 'Bagel saumon et fromage frais', d: 'Comme au comptoir, prêt en 5 minutes', s: ['matin', 'midi'], t: 5, b: 3,
    i: [['bagel', 90], ['saumon-fume', 60], ['fromage-frais', 30], ['avocat', 35], ['concombre', 60], ['citron', 5], ['aneth', 2]],
    e: ['Coupe le bagel en deux et fais-le griller 2 minutes.', 'Tartine le fromage frais mélangé au citron et à l’aneth.', 'Ajoute l’avocat en tranches, le concombre en rondelles et le saumon. Poivre et referme.'],
    k: ['froid', 'emporter', 'apres'],
  },
  {
    id: 'oeufs-cocotte', n: 'Œufs cocotte aux épinards', d: 'Jaune coulant et mouillettes', s: M, t: 20, b: 1,
    i: [['oeuf', 100], ['epinards', 100], ['creme-legere', 30], ['parmesan', 8], ['pain-complet', 60], ['beurre', 5]],
    e: ['Préchauffe le four à 180 °C. Fais tomber les épinards 2 minutes à la poêle avec le beurre, puis égoutte-les.', 'Mets-les dans un ramequin avec la crème. Casse les œufs par-dessus, ajoute le parmesan et poivre.', 'Enfourne 12 minutes : le blanc doit être pris et le jaune encore coulant.', 'Sers avec le pain grillé coupé en mouillettes.'],
    k: ['four'],
  },
  {
    id: 'muffins-oeufs', n: 'Muffins d’œufs, jambon et légumes', d: 'Une fournée pour plusieurs matins', s: ['matin', 'collation'], t: 30, b: 1,
    i: [['oeuf', 100], ['jambon', 60], ['epinards', 40], ['poivron', 40], ['avoine', 30], ['emmental', 15]],
    e: ['Préchauffe le four à 180 °C. Coupe le jambon, les épinards et le poivron en petits morceaux.', 'Bats les œufs avec l’avoine et l’emmental, sale peu et poivre. Laisse gonfler 5 minutes, puis mélange avec le reste.', 'Répartis dans des moules à muffins huilés et enfourne 18 minutes.', 'Laisse tiédir 5 minutes avant de démouler.'],
    k: ['four', 'batch', 'emporter', 'apres'], x: 'Ils se gardent 3 jours au frigo. Réchauffe-les 30 secondes au micro-ondes.',
  },
  {
    id: 'semoule-abricots', n: 'Crème de semoule aux abricots secs', d: 'Le dessert d’enfance, au petit-déjeuner', s: M, t: 10, b: 1,
    i: [['semoule-fine', 45], ['lait', 280], ['abricots-secs', 30], ['amandes', 12], ['miel', 6]],
    e: ['Coupe les abricots en petits dés. Porte le lait à frémissement avec les abricots.', 'Verse la semoule en pluie en fouettant.', 'Cuis 4 minutes à feu doux sans cesser de remuer, jusqu’à ce que ça épaississe.', 'Sers avec le miel et les amandes concassées. C’est bon chaud ou froid.'],
    k: ['avant', 'batch'],
  },
  {
    id: 'tartines-amande', n: 'Tartines purée d’amande et poire', d: 'Croquant, fondant, sans produit laitier', s: ['matin', 'collation'], t: 5, b: 2,
    i: [['pain-complet', 80], ['puree-amande', 24], ['poire', 130], ['graines-courge', 8], ['cannelle', 1]],
    e: ['Fais griller le pain.', 'Tartine la purée d’amande et pose la poire en fines tranches.', 'Ajoute les graines de courge et la cannelle.'],
    k: ['avant', 'froid'], x: 'Marche aussi avec une pomme ou une banane.',
  },
  {
    id: 'oeufs-turcs', n: 'Œufs à la turque', d: 'Pochés, sur un yaourt à l’ail', s: ['matin', 'midi'], t: 15, b: 1,
    i: [['oeuf', 100], ['yaourt-grec', 150], ['pain-complet', 60], ['beurre', 8], ['paprika', 2], ['ail', 2], ['aneth', 2]],
    e: ['Écrase l’ail et mélange-le au yaourt avec une pincée de sel.', 'Porte une casserole d’eau à frémissement. Casse chaque œuf dans une tasse, glisse-le dans l’eau et poche-le 3 minutes.', 'Fais fondre le beurre avec le paprika 1 minute à feu doux.', 'Étale le yaourt dans un bol, pose les œufs égouttés, puis verse le beurre et l’aneth. Mange avec le pain grillé.'],
  },
  {
    id: 'oeufs-coque', n: 'Œufs à la coque et mouillettes', d: 'Avec du comté et une orange', s: M, t: 8, b: 1,
    i: [['oeuf', 100], ['pain-complet', 60], ['comte', 20], ['beurre', 6], ['orange', 150]],
    e: ['Porte une casserole d’eau à ébullition. Plonge doucement les œufs et cuis-les 3 minutes.', 'Fais griller le pain, beurre-le et coupe-le en mouillettes.', 'Ouvre le haut des œufs, sale et trempe les mouillettes. Mange le comté à côté et termine par l’orange.'],
    x: 'Pour des œufs mollets, compte 6 minutes.',
  },
  {
    id: 'cottage-peche', n: 'Cottage, pêche et granola', d: 'L’été dans un bol', s: ['matin', 'collation'], t: 4, b: 2,
    i: [['cottage', 200], ['peche', 180], ['granola', 30], ['noisettes', 8], ['miel', 6]],
    e: ['Verse le cottage cheese dans un bol.', 'Coupe les pêches en quartiers et ajoute-les.', 'Termine avec le granola, les noisettes et le miel.'],
    k: ['froid', 'apres'], m: [6, 9], x: 'Hors saison, prends une poire ou une orange.',
  },
  {
    id: 'smoothie-vert', n: 'Smoothie vert kiwi et épinards', d: 'Un petit-déjeuner à boire', s: ['matin', 'collation'], t: 5, b: 1,
    i: [['skyr', 150], ['lait', 150], ['kiwi', 150], ['banane', 100], ['epinards', 40], ['avoine', 30]],
    e: ['Pèle les kiwis et la banane.', 'Mets tout dans le blender avec quelques glaçons.', 'Mixe 1 minute, jusqu’à ce que ce soit bien lisse.'],
    k: ['froid', 'emporter', 'apres'], x: 'Le goût des épinards disparaît derrière la banane.',
  },
  {
    id: 'quinoa-rouge', n: 'Quinoa au lait et fruits rouges', d: 'Comme un porridge, sans gluten ni lactose', s: M, t: 20, b: 2,
    i: [['quinoa', 55], ['boisson-soja', 250], ['fruits-rouges', 120], ['puree-amande', 10], ['sirop-erable', 10], ['cannelle', 1]],
    e: ['Rince le quinoa à l’eau froide.', 'Cuis-le 15 minutes à feu doux dans la boisson soja avec la cannelle, en remuant de temps en temps.', 'Ajoute les fruits rouges et chauffe encore 2 minutes.', 'Sers avec la purée d’amande et le sirop d’érable.'],
    k: ['avant', 'batch'],
  },

  // Déjeuners et dîners
  {
    id: 'bowl-saumon', n: 'Bowl saumon, riz et edamame', d: 'Avocat, concombre et sésame', s: R, t: 20, b: 3,
    i: [['riz', 65], ['saumon', 120], ['edamame', 60], ['avocat', 40], ['concombre', 80], ['sauce-soja', 12], ['sesame', 4]],
    e: ['Cuis le riz selon le paquet. Ajoute les edamame dans l’eau les 4 dernières minutes.', 'Cuis le saumon à la poêle bien chaude, 4 minutes côté peau puis 2 minutes de l’autre.', 'Coupe le concombre et l’avocat.', 'Dresse tout dans un bol, arrose de sauce soja et parsème de sésame.'],
    k: ['apres'],
  },
  {
    id: 'poulet-patate-douce', n: 'Poulet, patate douce et brocoli', d: 'Le classique du sportif, en mieux', s: R, t: 35, b: 2,
    i: [['poulet', 160], ['patate-douce', 250], ['brocoli', 200], ['huile-olive', 10], ['paprika', 2], ['citron', 10]],
    e: ['Préchauffe le four à 200 °C. Coupe la patate douce en cubes, mélange avec la moitié de l’huile et enfourne 15 minutes.', 'Frotte le poulet avec le paprika et le reste d’huile. Ajoute-le sur la plaque avec le brocoli.', 'Poursuis 18 minutes, jusqu’à ce que le poulet soit cuit à cœur.', 'Termine avec le citron, sale et poivre.'],
    k: ['apres', 'batch', 'four'], x: 'Double les quantités : ça se garde 3 jours au frigo.',
  },
  {
    id: 'bolognaise-complete', n: 'Spaghetti complets bolognaise', d: 'Sauce maison, bœuf maigre', s: R, t: 30, b: 2,
    i: [['pates-completes', 80], ['boeuf-5', 120], ['tomates-concassees', 200], ['oignon', 50], ['carotte', 50], ['parmesan', 10], ['huile-olive', 5], ['ail', 4], ['basilic', 2]],
    e: ['Hache l’oignon, la carotte et l’ail. Fais-les revenir 5 minutes dans l’huile.', 'Ajoute le bœuf et saisis-le à feu vif en l’émiettant.', 'Verse les tomates, sale, poivre et laisse mijoter 15 minutes.', 'Cuis les pâtes, mélange avec la sauce, ajoute le parmesan et le basilic.'],
    k: ['avant', 'batch'],
  },
  {
    id: 'curry-pois-chiches', n: 'Curry de pois chiches coco', d: 'Épinards, tomate et riz basmati', s: R, t: 25, b: 1,
    i: [['pois-chiches', 170], ['epinards', 100], ['lait-coco', 60], ['tomates-concassees', 150], ['oignon', 50], ['riz', 50], ['curry', 4], ['ail', 4], ['huile-colza', 4]],
    e: ['Lance la cuisson du riz.', 'Fais revenir l’oignon et l’ail 4 minutes dans l’huile, ajoute le curry et remue 30 secondes.', 'Verse les tomates, le lait de coco et les pois chiches rincés. Mijote 12 minutes.', 'Ajoute les épinards, attends qu’ils tombent et sers avec le riz.'],
    k: ['avant', 'batch'],
  },
  {
    id: 'chili-maison', n: 'Chili con carne', d: 'Encore meilleur le lendemain', s: R, t: 35, b: 1,
    i: [['boeuf-5', 110], ['haricots-rouges', 130], ['tomates-concassees', 200], ['poivron', 80], ['oignon', 50], ['riz', 45], ['huile-colza', 5], ['cumin', 2], ['paprika', 2]],
    e: ['Fais revenir l’oignon et le poivron 5 minutes dans l’huile.', 'Ajoute le bœuf et les épices, saisis 3 minutes.', 'Verse les tomates et les haricots rincés. Laisse mijoter 20 minutes à couvert.', 'Sers avec le riz.'],
    k: ['apres', 'batch'],
  },
  {
    id: 'cabillaud-lentilles', n: 'Cabillaud, lentilles et poireaux', d: 'Fondant, léger et très protéiné', s: R, t: 30, b: 3,
    i: [['cabillaud', 170], ['lentilles', 60], ['poireau', 150], ['creme-legere', 25], ['moutarde', 5], ['huile-olive', 6], ['citron', 5]],
    e: ['Cuis les lentilles 25 minutes dans l’eau, sans sel.', 'Émince le poireau et fais-le fondre 12 minutes à feu doux avec l’huile et un fond d’eau.', 'Pose le poisson dessus, couvre et cuis 7 minutes.', 'Mélange la crème, la moutarde et le citron. Verse sur le poisson et sers avec les lentilles.'],
    m: [10, 4],
  },
  {
    id: 'wok-boeuf', n: 'Wok de bœuf, brocoli et nouilles', d: 'Quinze minutes, une seule poêle', s: R, t: 15, b: 2,
    i: [['rumsteck', 130], ['nouilles-oeufs', 65], ['brocoli', 150], ['poivron', 70], ['sauce-soja', 18], ['huile-sesame', 8], ['gingembre', 5], ['ail', 4]],
    e: ['Cuis les nouilles, égoutte-les. Coupe le bœuf en fines lanières.', 'Chauffe la moitié de l’huile à feu très vif et saisis le bœuf 1 minute. Réserve.', 'Dans la même poêle, saute le brocoli et le poivron 5 minutes avec un fond d’eau, puis l’ail et le gingembre.', 'Remets le bœuf et les nouilles, ajoute la sauce soja et mélange 1 minute.'],
    k: ['apres'],
  },
  {
    id: 'cesar-poulet', n: 'Salade César au poulet grillé', d: 'Sauce légère au yaourt', s: R, t: 15, b: 2,
    i: [['poulet', 150], ['romaine', 120], ['parmesan', 20], ['baguette', 40], ['yaourt-grec', 40], ['huile-olive', 8], ['moutarde', 5], ['citron', 10], ['ail', 2]],
    e: ['Coupe le pain en cubes et dore-le à la poêle avec un peu d’huile.', 'Cuis le poulet 6 minutes de chaque côté, puis tranche-le.', 'Mélange le yaourt, la moutarde, le citron, l’ail râpé et le reste d’huile.', 'Mélange la salade et la sauce, ajoute le poulet, les croûtons et le parmesan.'],
    k: ['leger'],
  },
  {
    id: 'taboule-quinoa', n: 'Taboulé de quinoa à la feta', d: 'Pois chiches, herbes et citron', s: R, t: 20, b: 2,
    i: [['quinoa', 60], ['pois-chiches', 100], ['feta', 50], ['tomates-cerises', 120], ['concombre', 100], ['persil', 12], ['menthe', 4], ['citron', 15], ['huile-olive', 10]],
    e: ['Rince le quinoa, cuis-le 12 minutes et laisse-le refroidir.', 'Coupe les tomates et le concombre en petits dés, hache les herbes.', 'Mélange tout avec les pois chiches rincés, le citron et l’huile.', 'Émiette la feta dessus.'],
    k: ['froid', 'batch', 'emporter'],
  },
  {
    id: 'burrito-bowl', n: 'Burrito bowl au poulet', d: 'Riz, haricots noirs, maïs et avocat', s: R, t: 20, b: 2,
    i: [['poulet', 140], ['riz', 50], ['haricots-noirs', 90], ['mais', 50], ['avocat', 50], ['tomate', 80], ['citron-vert', 10], ['huile-colza', 4], ['paprika', 2], ['cumin', 1], ['coriandre', 4]],
    e: ['Cuis le riz. Rince les haricots et le maïs.', 'Coupe le poulet en dés, enrobe-le d’épices et dore-le 7 minutes dans l’huile.', 'Écrase l’avocat avec la moitié du citron vert.', 'Dresse le tout en bol avec la tomate en dés, la coriandre et le reste de citron vert.'],
    k: ['apres', 'batch'],
  },
  {
    id: 'wrap-houmous', n: 'Wrap poulet houmous', d: 'À emporter, prêt en dix minutes', s: R, t: 10, b: 2,
    i: [['tortilla-complete', 60], ['poulet-cuit', 100], ['houmous', 45], ['carotte', 50], ['concombre', 50], ['roquette', 20]],
    e: ['Tranche le poulet cuit, râpe la carotte et coupe le concombre en bâtonnets.', 'Tartine l’houmous sur la tortilla.', 'Ajoute le poulet, les légumes et la roquette.', 'Roule serré et coupe en deux.'],
    k: ['emporter'], x: 'Parfait pour finir un reste de poulet rôti.',
  },
  {
    id: 'bavette-pdt', n: 'Bavette, pommes de terre et haricots verts', d: 'Comme au bistrot, sans la friture', s: R, t: 35, b: 3,
    i: [['bavette', 150], ['pdt', 250], ['haricots-verts', 150], ['echalote', 25], ['huile-olive', 10], ['moutarde', 5]],
    e: ['Four à 210 °C. Coupe les pommes de terre en quartiers, mélange avec la moitié de l’huile et enfourne 30 minutes.', 'Cuis les haricots verts 8 minutes à l’eau bouillante salée.', 'Saisis la bavette 2 à 3 minutes par face à feu très vif. Laisse-la reposer 5 minutes.', 'Fais fondre l’échalote dans la même poêle, tranche la viande et sers avec la moutarde.'],
    k: ['apres', 'four'],
  },
  {
    id: 'crevettes-ail', n: 'Crevettes à l’ail, riz et courgettes', d: 'Citron, persil, vingt minutes', s: R, t: 20, b: 3,
    i: [['crevettes', 180], ['riz', 70], ['courgette', 200], ['huile-olive', 10], ['ail', 6], ['citron', 10], ['persil', 4]],
    e: ['Lance la cuisson du riz.', 'Coupe la courgette en demi-rondelles et dore-la 6 minutes dans la moitié de l’huile. Réserve.', 'Saisis les crevettes 2 minutes par face avec le reste d’huile et l’ail.', 'Remets les courgettes, ajoute le citron et le persil, sers sur le riz.'],
    k: ['avant'],
  },
  {
    id: 'pates-poulet-champignons', n: 'Pâtes crémeuses poulet champignons', d: 'Réconfortantes et bien dosées', s: R, t: 20, b: 2,
    i: [['pates', 75], ['poulet', 130], ['champignons', 150], ['creme-legere', 40], ['parmesan', 10], ['oignon', 30], ['huile-olive', 4], ['ail', 4], ['persil', 4]],
    e: ['Cuis les pâtes et garde un petit verre d’eau de cuisson.', 'Dore le poulet en morceaux 6 minutes dans l’huile. Réserve.', 'Fais revenir l’oignon, l’ail et les champignons 6 minutes à feu vif.', 'Ajoute la crème, un peu d’eau de cuisson, le poulet et les pâtes. Termine avec le parmesan et le persil.'],
    k: ['avant'],
  },
  {
    id: 'saumon-asperges', n: 'Saumon au four, asperges et grenailles', d: 'Sauce yaourt à l’aneth', s: R, t: 35, b: 3,
    i: [['saumon', 130], ['pdt', 220], ['asperges', 150], ['yaourt-grec', 40], ['huile-olive', 5], ['citron', 10], ['aneth', 3]],
    e: ['Four à 200 °C. Coupe les pommes de terre en deux, huile-les et enfourne 20 minutes.', 'Ajoute les asperges et le saumon sur la plaque. Poursuis 12 minutes.', 'Mélange le yaourt, le citron et l’aneth.', 'Sers avec la sauce à part.'],
    k: ['four'], m: [4, 6], x: 'Hors saison, prends du brocoli ou des haricots verts.',
  },
  {
    id: 'salade-thon', n: 'Thon, haricots blancs et tomates', d: 'Huit minutes, zéro cuisson', s: R, t: 8, b: 1,
    i: [['thon', 112], ['haricots-blancs', 170], ['tomates-cerises', 150], ['pain-complet', 40], ['oignon-rouge', 25], ['roquette', 30], ['olives', 16], ['huile-olive', 9], ['vinaigre', 8]],
    e: ['Égoutte le thon, rince les haricots.', 'Coupe les tomates en deux et émince finement l’oignon.', 'Mélange tout avec l’huile, le vinaigre, les olives et la roquette. Poivre.', 'Sers avec le pain.'],
    k: ['froid', 'emporter'],
  },
  {
    id: 'soba-tofu', n: 'Soba, tofu croustillant et edamame', d: 'Végétal et riche en protéines', s: R, t: 20, b: 2,
    i: [['tofu', 140], ['soba', 65], ['edamame', 50], ['chou-rouge', 60], ['carotte', 60], ['sauce-soja', 18], ['huile-sesame', 8], ['maizena', 6], ['sesame', 4], ['gingembre', 4]],
    e: ['Éponge le tofu, coupe-le en cubes et enrobe-le de fécule.', 'Dore-le 8 minutes dans l’huile en le retournant.', 'Cuis les soba et les edamame 4 minutes, rince à l’eau froide.', 'Mélange avec le chou et la carotte râpés, la sauce soja et le gingembre. Ajoute le tofu et le sésame.'],
    k: ['avant'],
  },
  {
    id: 'chakchouka', n: 'Chakchouka à la feta', d: 'Œufs pochés dans la tomate épicée', s: ['midi', 'soir', 'matin'], t: 25, b: 1,
    i: [['oeuf', 150], ['tomates-concassees', 300], ['poivron', 120], ['oignon', 60], ['feta', 30], ['pita-complete', 64], ['huile-olive', 6], ['ail', 4], ['cumin', 2], ['paprika', 2]],
    e: ['Fais fondre l’oignon et le poivron 8 minutes dans l’huile.', 'Ajoute l’ail, les épices et les tomates. Mijote 8 minutes.', 'Creuse des puits, casse les œufs dedans, couvre et cuis 5 minutes.', 'Émiette la feta et sers avec la pita chaude.'],
  },
  {
    id: 'dahl-corail', n: 'Dahl de lentilles corail', d: 'Doux, épicé, très économique', s: R, t: 25, b: 1,
    i: [['lentilles-corail', 75], ['lait-coco', 50], ['tomates-concassees', 120], ['epinards', 60], ['oignon', 50], ['riz', 40], ['huile-colza', 4], ['curry', 3], ['gingembre', 5], ['ail', 4], ['coriandre', 4]],
    e: ['Fais revenir l’oignon, l’ail et le gingembre 4 minutes dans l’huile. Ajoute le curry.', 'Verse les lentilles rincées, les tomates et 300 ml d’eau. Cuis 15 minutes en remuant.', 'Ajoute le lait de coco et les épinards, 3 minutes de plus.', 'Sers avec le riz et la coriandre.'],
    k: ['avant', 'batch'],
  },
  {
    id: 'poke-thon', n: 'Poke bowl au thon', d: 'Mangue, avocat et chou rouge', s: R, t: 20, b: 3,
    i: [['thon-frais', 130], ['riz', 65], ['mangue', 80], ['avocat', 50], ['concombre', 70], ['chou-rouge', 40], ['sauce-soja', 12], ['citron-vert', 5], ['sesame', 5]],
    e: ['Cuis le riz et laisse-le tiédir.', 'Coupe le thon en cubes, mélange-le avec la sauce soja et le citron vert.', 'Coupe la mangue, l’avocat et le concombre, émince le chou.', 'Dresse sur le riz et ajoute le sésame.'],
    k: ['froid', 'apres'], x: 'Prends un thon vendu pour être mangé cru, et mange-le le jour même.',
  },
  {
    id: 'couscous-express', n: 'Couscous express au poulet', d: 'Légumes fondants et pois chiches', s: R, t: 25, b: 2,
    i: [['poulet-cuisse', 140], ['semoule', 60], ['courgette', 120], ['carotte', 100], ['pois-chiches', 60], ['coulis', 100], ['oignon', 40], ['huile-olive', 5], ['cumin', 2], ['paprika', 2]],
    e: ['Dore le poulet et l’oignon 5 minutes dans l’huile avec les épices.', 'Ajoute la carotte en rondelles, le coulis et 200 ml d’eau. Mijote 10 minutes.', 'Ajoute la courgette et les pois chiches, 8 minutes de plus.', 'Verse le même volume d’eau bouillante sur la semoule, couvre 5 minutes, égrène et sers.'],
    k: ['avant', 'batch'],
  },
  {
    id: 'galette-bretonne', n: 'Galette complète et salade', d: 'Sarrasin, jambon, œuf, fromage', s: R, t: 20, b: 1,
    i: [['farine-sarrasin', 60], ['oeuf', 50], ['jambon', 60], ['emmental', 25], ['salade', 60], ['beurre', 5], ['huile-olive', 5], ['vinaigre', 5]],
    e: ['Mélange la farine, 150 ml d’eau et une pincée de sel. Laisse reposer 10 minutes si tu peux.', 'Étale la pâte dans une poêle beurrée bien chaude, 3 minutes par face.', 'Ajoute le fromage, le jambon et l’œuf au centre. Replie les bords et couvre 3 minutes.', 'Sers avec la salade assaisonnée d’huile et de vinaigre.'],
  },
  {
    id: 'filet-mignon', n: 'Filet mignon moutarde et purée', d: 'Avec des haricots verts', s: R, t: 35, b: 2,
    i: [['porc', 150], ['pdt', 250], ['haricots-verts', 150], ['lait', 60], ['creme-legere', 20], ['moutarde', 10], ['beurre', 8], ['huile-olive', 4]],
    e: ['Cuis les pommes de terre 20 minutes à l’eau, les haricots verts 8 minutes.', 'Coupe le porc en médaillons et saisis-les 3 minutes par face dans l’huile.', 'Hors du feu, ajoute la crème et la moutarde dans la poêle.', 'Écrase les pommes de terre avec le lait chaud et le beurre, puis sers.'],
  },
  {
    id: 'riz-saute', n: 'Riz sauté aux œufs et petits pois', d: 'Anti-gaspi avec un reste de riz', s: R, t: 15, b: 1,
    i: [['riz', 70], ['oeuf', 150], ['petits-pois', 80], ['carotte', 50], ['sauce-soja', 15], ['huile-sesame', 7], ['gingembre', 4], ['ciboulette', 3]],
    e: ['Cuis le riz, ou prends un reste de la veille : c’est encore mieux.', 'Brouille les œufs 1 minute dans la moitié de l’huile. Réserve.', 'Saute la carotte en petits dés, les petits pois et le gingembre 4 minutes.', 'Ajoute le riz et la sauce soja, puis les œufs et la ciboulette.'],
    k: ['avant'],
  },
  {
    id: 'burger-maison', n: 'Burger maison et potatoes au four', d: 'Le vrai plaisir, macros comprises', s: R, t: 35, b: 2,
    i: [['pain-burger', 65], ['boeuf-5', 125], ['cheddar', 20], ['pdt', 200], ['tomate', 50], ['salade', 20], ['oignon-rouge', 15], ['cornichons', 16], ['moutarde', 5], ['huile-olive', 8]],
    e: ['Four à 210 °C. Coupe les pommes de terre en quartiers, huile, sale et enfourne 30 minutes.', 'Façonne le steak et cuis-le à la poêle bien chaude, au moins 3 minutes par face. Ajoute le cheddar à la fin.', 'Toaste le pain et tartine la moutarde.', 'Monte le burger avec la salade, la tomate, l’oignon et les cornichons.'],
    k: ['apres', 'four'],
  },
  {
    id: 'pita-pizza', n: 'Pitas façon pizza', d: 'Jambon, champignons, mozzarella', s: R, t: 15, b: 1,
    i: [['pita-complete', 128], ['coulis', 80], ['mozza-rapee', 50], ['jambon', 60], ['champignons', 60], ['roquette', 20], ['basilic', 2]],
    e: ['Préchauffe le four à 220 °C.', 'Étale le coulis sur les pitas. Ajoute le jambon, les champignons émincés et la mozzarella.', 'Enfourne 8 à 10 minutes.', 'Ajoute la roquette et le basilic à la sortie du four.'],
    k: ['four'],
  },
  {
    id: 'bouillon-poulet', n: 'Bouillon de poulet, nouilles de riz', d: 'Gingembre, citron vert, coriandre', s: R, t: 25, b: 2,
    i: [['poulet', 140], ['nouilles-riz', 60], ['shiitake', 60], ['carotte', 50], ['pousses-soja', 60], ['sauce-soja', 15], ['gingembre', 8], ['ail', 4], ['citron-vert', 10], ['coriandre', 6]],
    e: ['Porte 600 ml d’eau à ébullition avec la sauce soja, le gingembre et l’ail.', 'Ajoute le poulet et la carotte, baisse le feu et poche 14 minutes.', 'Sors le poulet et effiloche-le. Cuis les nouilles et les champignons 4 minutes dans le bouillon.', 'Sers avec le poulet, les pousses de soja, la coriandre et le citron vert.'],
    k: ['leger'],
  },
  {
    id: 'veloute-potiron', n: 'Velouté de potiron, œufs et tartine', d: 'Chèvre fondu et graines de courge', s: R, t: 30, b: 1,
    i: [['potiron', 350], ['pdt', 80], ['oignon', 40], ['oeuf', 100], ['pain-complet', 50], ['chevre', 25], ['creme-legere', 20], ['graines-courge', 5]],
    e: ['Coupe le potiron et la pomme de terre. Couvre d’eau avec l’oignon et cuis 20 minutes.', 'Cuis les œufs 6 minutes dans l’eau bouillante, puis écale-les.', 'Fais griller le pain avec le chèvre dessus.', 'Mixe la soupe avec la crème, ajoute les graines et sers avec les œufs et la tartine.'],
    k: ['batch'], m: [9, 2],
  },
  {
    id: 'salade-lentilles', n: 'Lentilles, betterave et chèvre', d: 'Noix et vinaigre balsamique', s: R, t: 25, b: 1,
    i: [['lentilles', 70], ['betterave', 120], ['chevre', 40], ['roquette', 40], ['noix', 12], ['echalote', 10], ['huile-olive', 7], ['balsamique', 8]],
    e: ['Cuis les lentilles 22 minutes, égoutte et laisse tiédir.', 'Coupe la betterave en dés, émince l’échalote.', 'Mélange avec l’huile et le vinaigre.', 'Ajoute la roquette, le chèvre et les noix.'],
    k: ['froid', 'batch', 'emporter'],
  },
  {
    id: 'gratin-chou-fleur', n: 'Gratin de chou-fleur au jambon', d: 'Copieux et peu calorique', s: R, t: 40, b: 1,
    i: [['chou-fleur', 300], ['jambon', 80], ['lait', 150], ['emmental', 40], ['farine', 12], ['beurre', 8], ['moutarde', 3]],
    e: ['Cuis le chou-fleur 10 minutes à la vapeur. Four à 200 °C.', 'Fais fondre le beurre, ajoute la farine puis le lait petit à petit. Remue jusqu’à ce que ça épaississe, ajoute la moutarde.', 'Mets le chou-fleur et le jambon dans un plat, nappe de sauce, ajoute le fromage.', 'Gratine 20 minutes.'],
    k: ['four', 'leger', 'batch'], m: [10, 4],
  },
  {
    id: 'sardines-pdt', n: 'Sardines, pommes de terre et herbes', d: 'Sauce yaourt, oméga-3 à petit prix', s: R, t: 25, b: 1,
    i: [['sardines', 90], ['pdt', 250], ['yaourt-grec', 60], ['concombre', 100], ['radis', 40], ['ciboulette', 4], ['echalote', 10], ['citron', 10]],
    e: ['Cuis les pommes de terre 20 minutes à l’eau, coupe-les en rondelles.', 'Mélange le yaourt, la ciboulette, l’échalote et le citron.', 'Tranche le concombre et les radis.', 'Dresse le tout avec les sardines et la sauce.'],
  },
  {
    id: 'aubergine-quinoa', n: 'Aubergine rôtie, quinoa et tahini', d: 'Grenade, pois chiches et persil', s: R, t: 35, b: 2,
    i: [['aubergine', 250], ['quinoa', 60], ['pois-chiches', 110], ['tahini', 16], ['grenade', 30], ['huile-olive', 8], ['citron', 10], ['persil', 6], ['ail', 2]],
    e: ['Four à 210 °C. Coupe l’aubergine en deux, quadrille la chair, huile et enfourne 30 minutes.', 'Cuis le quinoa 12 minutes. Ajoute les pois chiches les 10 dernières minutes sur la plaque.', 'Délaye le tahini avec le citron, l’ail et 2 cuillères d’eau.', 'Dresse, nappe de sauce, ajoute la grenade et le persil.'],
    k: ['four'],
  },
  {
    id: 'tacos-boeuf', n: 'Tacos de bœuf', d: 'Les vrais, à la mexicaine', s: R, t: 20, b: 2,
    i: [['tortilla-mais', 75], ['boeuf-5', 130], ['haricots-noirs', 60], ['avocat', 40], ['tomate', 80], ['oignon-rouge', 20], ['citron-vert', 10], ['huile-colza', 4], ['cumin', 2], ['paprika', 2], ['coriandre', 4]],
    e: ['Saisis le bœuf 5 minutes dans l’huile avec les épices. Ajoute les haricots rincés.', 'Coupe la tomate et l’oignon en petits dés, mélange avec le citron vert et la coriandre.', 'Réchauffe les tortillas 20 secondes par face à sec.', 'Garnis de bœuf, de salsa et d’avocat.'],
    k: ['apres'],
  },
  {
    id: 'dinde-boulgour', n: 'Dinde, boulgour et légumes du soleil', d: 'Courgette, aubergine et poivron', s: R, t: 30, b: 2,
    i: [['dinde', 150], ['boulgour', 60], ['courgette', 120], ['aubergine', 100], ['poivron', 60], ['tomates-concassees', 150], ['huile-olive', 10], ['ail', 4], ['basilic', 3]],
    e: ['Coupe les légumes en dés et dore-les 8 minutes dans les deux tiers de l’huile.', 'Ajoute l’ail et les tomates, mijote 12 minutes.', 'Cuis le boulgour 10 minutes.', 'Saisis la dinde 3 minutes par face et sers avec le basilic.'],
    k: ['batch'],
  },
  {
    id: 'truite-amandes', n: 'Truite aux amandes, riz et haricots verts', d: 'Simple et élégant', s: R, t: 20, b: 2,
    i: [['truite', 130], ['riz', 55], ['haricots-verts', 200], ['amandes', 15], ['beurre', 5], ['citron', 10], ['persil', 3]],
    e: ['Lance le riz et les haricots verts.', 'Dore les amandes effilées 2 minutes à sec. Réserve.', 'Cuis la truite dans le beurre, 4 minutes côté peau puis 1 minute de l’autre.', 'Ajoute le citron, les amandes et le persil.'],
  },
  {
    id: 'pates-mozza', n: 'Salade de pâtes tomate mozza', d: 'Jambon cru, pesto et roquette', s: R, t: 15, b: 2,
    i: [['pates', 75], ['mozzarella', 60], ['tomates-cerises', 150], ['jambon-cru', 30], ['roquette', 30], ['pesto', 10]],
    e: ['Cuis les pâtes, rince-les à l’eau froide.', 'Mélange-les avec le pesto et une cuillère d’eau de cuisson.', 'Ajoute les tomates coupées, la mozzarella en morceaux et la roquette.', 'Termine avec le jambon cru.'],
    k: ['froid', 'emporter', 'avant'], m: [5, 9],
  },
  {
    id: 'soupe-lentilles', n: 'Soupe de lentilles aux carottes', d: 'Végétale, moins de deux euros', s: R, t: 35, b: 1,
    i: [['lentilles', 70], ['carotte', 120], ['tomates-concassees', 100], ['oignon', 50], ['pain-complet', 50], ['huile-olive', 8], ['cumin', 2], ['ail', 4]],
    e: ['Fais revenir l’oignon, l’ail et le cumin 4 minutes dans l’huile.', 'Ajoute les carottes en dés, les lentilles, les tomates et 600 ml d’eau.', 'Cuis 25 minutes à petits bouillons. Sale à la fin.', 'Mixe la moitié pour l’épaissir et sers avec le pain.'],
    k: ['batch', 'leger'],
  },
  {
    id: 'sandwich-dinde', n: 'Sandwich dinde avocat', d: 'Cinq minutes, à emporter', s: ['midi'], t: 5, b: 1,
    i: [['pain-complet', 100], ['blanc-dinde', 90], ['avocat', 50], ['tomate', 60], ['salade', 20], ['moutarde', 5]],
    e: ['Écrase l’avocat sur une tranche de pain, sale et poivre.', 'Tartine l’autre tranche de moutarde.', 'Ajoute la dinde, la tomate et la salade. Referme et coupe en deux.'],
    k: ['froid', 'emporter'],
  },
  {
    id: 'tortilla-pdt', n: 'Tortilla de pommes de terre', d: 'À l’espagnole, avec une salade', s: R, t: 30, b: 1,
    i: [['oeuf', 150], ['pdt', 200], ['oignon', 60], ['huile-olive', 9], ['salade', 60], ['vinaigre', 5]],
    e: ['Coupe les pommes de terre et l’oignon en fines lamelles. Cuis-les 15 minutes à couvert dans l’huile, à feu doux.', 'Bats les œufs, mélange avec les pommes de terre, sale.', 'Reverse dans la poêle et cuis 4 minutes. Retourne avec une assiette, 3 minutes de plus.', 'Sers tiède avec la salade.'],
    k: ['batch', 'emporter'],
  },

  {
    id: 'poulet-basquaise', n: 'Poulet basquaise et riz', d: 'Poivrons fondants, sauce tomate', s: R, t: 45, b: 2,
    i: [['poulet-cuisse', 150], ['poivron', 100], ['poivron-vert', 80], ['tomates-concassees', 150], ['oignon', 60], ['riz', 60], ['huile-olive', 7], ['ail', 4], ['paprika', 2]],
    e: ['Coupe le poulet en morceaux et fais-le dorer 6 minutes à l’huile d’olive dans une cocotte. Réserve-le.', 'Fais revenir l’oignon, l’ail et les poivrons en lanières 8 minutes dans la même cocotte.', 'Ajoute les tomates, le paprika et le poulet. Couvre et laisse mijoter 25 minutes à feu doux.', 'Pendant ce temps, cuis le riz. Sers-le avec la sauce bien chaude.'],
    k: ['batch', 'apres'],
  },
  {
    id: 'poulet-yassa', n: 'Poulet yassa', d: 'Citron, oignons fondants et olives', s: R, t: 45, b: 1,
    i: [['poulet-cuisse', 150], ['oignon', 200], ['riz', 60], ['olives-vertes', 20], ['citron', 24], ['moutarde', 10], ['huile-colza', 8], ['ail', 4], ['thym', 1]],
    e: ['Mélange le poulet avec le citron, la moutarde, l’ail écrasé et la moitié de l’huile. Coupe les oignons en lamelles.', 'Égoutte le poulet et fais-le dorer 8 minutes dans une sauteuse avec le reste d’huile. Réserve-le.', 'Fais fondre les oignons 15 minutes à feu moyen dans la même sauteuse, en remuant, jusqu’à ce qu’ils soient bien dorés.', 'Remets le poulet, la marinade, les olives, le thym et un demi-verre d’eau. Couvre et laisse mijoter 15 minutes.', 'Pendant ce temps, cuis le riz, puis sers.'],
    k: ['batch'], x: 'Encore meilleur si le poulet marine une nuit au frigo.',
  },
  {
    id: 'poulet-tikka', n: 'Poulet tikka masala', d: 'La sauce onctueuse, sans les litres de crème', s: R, t: 35, b: 2,
    i: [['poulet', 150], ['riz', 60], ['coulis', 150], ['yaourt-grec', 60], ['oignon', 60], ['creme-legere', 20], ['huile-colza', 6], ['gingembre', 6], ['ail', 4], ['garam-masala', 3], ['paprika', 2], ['coriandre', 3]],
    e: ['Coupe le poulet en cubes. Mélange-le avec le yaourt, la moitié du garam masala et du paprika.', 'Saisis le poulet 5 minutes à feu vif dans la moitié de l’huile. Réserve-le.', 'Fais revenir l’oignon, l’ail et le gingembre 6 minutes avec le reste d’huile et d’épices.', 'Ajoute le coulis et laisse mijoter 10 minutes. Remets le poulet et la crème, puis cuis encore 5 minutes.', 'Sers avec le riz et la coriandre.'],
    k: ['apres', 'batch'],
  },
  {
    id: 'poulet-teriyaki', n: 'Poulet teriyaki et brocoli', d: 'Laqué, sucré-salé, prêt en 20 minutes', s: R, t: 20, b: 2,
    i: [['poulet-cuisse', 150], ['brocoli', 180], ['riz', 65], ['sauce-soja', 20], ['miel', 10], ['gingembre', 5], ['huile-colza', 4], ['sesame', 4], ['maizena', 3], ['ail', 2]],
    e: ['Lance la cuisson du riz. Coupe le brocoli en petits bouquets et cuis-le 5 minutes à la vapeur.', 'Mélange la sauce soja, le miel, le gingembre et l’ail râpés, la fécule et 3 c. à soupe d’eau.', 'Fais dorer le poulet en morceaux 8 minutes dans l’huile, à feu moyen.', 'Verse la sauce et remue 2 minutes, jusqu’à ce qu’elle nappe le poulet.', 'Sers avec le riz et le brocoli, puis parsème de sésame.'],
    k: ['apres'],
  },
  {
    id: 'tajine-poulet', n: 'Tajine de poulet aux abricots', d: 'Doux et parfumé, avec de la semoule', s: R, t: 50, b: 2,
    i: [['poulet-cuisse', 140], ['semoule', 55], ['carotte', 120], ['oignon', 60], ['abricots-secs', 32], ['amandes', 10], ['huile-olive', 5], ['ras-el-hanout', 3], ['coriandre', 3]],
    e: ['Fais dorer le poulet 6 minutes à l’huile dans une cocotte. Ajoute l’oignon émincé et cuis encore 5 minutes.', 'Ajoute le ras el hanout, les carottes en rondelles, les abricots et un grand verre d’eau.', 'Couvre et laisse mijoter 30 minutes à feu doux.', 'Verse le même volume d’eau bouillante que de semoule, couvre 5 minutes et égrène à la fourchette.', 'Sers avec les amandes et la coriandre.'],
    k: ['avant', 'batch'],
  },
  {
    id: 'fajitas-poulet', n: 'Fajitas de poulet', d: 'Poivrons grillés, à rouler soi-même', s: R, t: 20, b: 2,
    i: [['tortilla-petite', 120], ['poulet', 130], ['poivron', 120], ['oignon', 60], ['yaourt-grec', 50], ['salade', 20], ['citron-vert', 8], ['huile-colza', 5], ['paprika', 2], ['cumin', 2]],
    e: ['Coupe le poulet, le poivron et l’oignon en lanières. Mélange le poulet avec le paprika, le cumin et le citron vert.', 'Saisis le poulet 5 minutes dans l’huile, à feu vif. Réserve-le.', 'Fais griller le poivron et l’oignon 6 minutes dans la même poêle, puis remets le poulet.', 'Réchauffe les tortillas 30 secondes par face à sec. Garnis avec la salade et le yaourt salé.'],
    k: ['apres'],
  },
  {
    id: 'poulet-roti', n: 'Poulet rôti, carottes et pommes de terre', d: 'Tout sur la même plaque', s: R, t: 50, b: 1,
    i: [['poulet-cuisse', 170], ['pdt', 250], ['carotte', 150], ['oignon', 60], ['huile-olive', 10], ['ail', 8], ['citron', 8], ['thym', 1]],
    e: ['Préchauffe le four à 200 °C. Coupe les pommes de terre et les carottes en morceaux, l’oignon en quartiers.', 'Mélange-les sur une plaque avec l’huile, le thym et les gousses d’ail entières. Sale, poivre et pose le poulet par-dessus.', 'Enfourne 40 minutes. Remue les légumes à mi-cuisson.', 'Arrose de citron. Le jus du poulet doit être clair quand tu piques la chair.'],
    k: ['four', 'batch', 'apres'],
  },
  {
    id: 'curry-thai', n: 'Curry thaï de poulet aux haricots verts', d: 'Coco, citron vert et basilic', s: R, t: 25, b: 2,
    i: [['poulet', 140], ['riz', 55], ['haricots-verts', 150], ['poivron', 70], ['lait-coco', 80], ['nuoc-mam', 8], ['citron-vert', 8], ['gingembre', 6], ['curry', 4], ['huile-colza', 3], ['basilic', 3]],
    e: ['Lance la cuisson du riz. Coupe le poulet en lamelles et le poivron en lanières.', 'Fais revenir le gingembre et le curry 1 minute dans l’huile.', 'Ajoute le poulet et cuis 4 minutes en remuant.', 'Verse le lait de coco et un demi-verre d’eau. Ajoute les légumes et laisse mijoter 10 minutes.', 'Termine avec le nuoc-mam, le citron vert et le basilic.'],
    k: ['apres', 'batch'],
  },
  {
    id: 'dinde-panee', n: 'Escalope panée au four et spaghettis', d: 'Croustillante, sans friture', s: R, t: 25, b: 1,
    i: [['dinde', 130], ['pates', 60], ['coulis', 120], ['oeuf', 50], ['chapelure', 20], ['parmesan', 8], ['huile-olive', 7], ['ail', 2], ['basilic', 2]],
    e: ['Préchauffe le four à 210 °C. Mélange la chapelure et le parmesan dans une assiette. Bats l’œuf dans une autre.', 'Passe l’escalope dans l’œuf, puis dans la chapelure. Pose-la sur une plaque et arrose-la avec la moitié de l’huile.', 'Enfourne 15 minutes en la retournant à mi-cuisson.', 'Fais revenir l’ail 1 minute dans le reste d’huile, ajoute le coulis et laisse mijoter 10 minutes. Cuis les pâtes.', 'Sers les pâtes avec la sauce et le basilic, l’escalope à côté.'],
    k: ['four', 'apres'],
  },
  {
    id: 'mafe-poulet', n: 'Mafé de poulet', d: 'Sauce cacahuète, patate douce et riz', s: R, t: 45, b: 1,
    i: [['poulet-cuisse', 130], ['riz', 45], ['tomates-concassees', 120], ['patate-douce', 100], ['carotte', 60], ['oignon', 50], ['beurre-cacahuete', 20], ['concentre-tomate', 10], ['huile-colza', 3], ['ail', 4]],
    e: ['Fais dorer le poulet 6 minutes dans l’huile. Ajoute l’oignon et l’ail, puis cuis encore 4 minutes.', 'Ajoute le concentré, les tomates, la carotte et la patate douce en gros dés. Couvre d’eau à mi-hauteur.', 'Couvre et laisse mijoter 25 minutes.', 'Délaie le beurre de cacahuète dans une louche de sauce, verse-le et cuis encore 5 minutes sans couvrir.', 'Sers avec le riz.'],
    k: ['batch'], x: 'Une pointe de piment change tout.',
  },
  {
    id: 'gyros-poulet', n: 'Gyros de poulet et tzatziki', d: 'Le kebab maison, en plus léger', s: R, t: 20, b: 2,
    i: [['poulet', 150], ['pita', 60], ['yaourt-grec', 90], ['concombre', 80], ['tomate', 80], ['salade', 30], ['oignon-rouge', 20], ['huile-olive', 9], ['citron', 8], ['paprika', 2], ['origan', 1], ['ail', 2]],
    e: ['Coupe le poulet en fines lanières. Mélange-le avec la moitié de l’huile, le paprika, l’origan et la moitié du citron.', 'Râpe le concombre, presse-le, puis mélange-le au yaourt avec l’ail et le reste de citron.', 'Saisis le poulet 6 minutes dans le reste d’huile, à feu vif, jusqu’à ce que les bords grillent.', 'Réchauffe la pita 1 minute et garnis-la avec les crudités, le poulet et le tzatziki.'],
    k: ['apres', 'emporter'],
  },
  {
    id: 'club-sandwich', n: 'Club sandwich au poulet', d: 'Trois étages pour les grosses faims', s: R, t: 15, b: 2,
    i: [['pain-complet', 120], ['poulet-cuit', 80], ['oeuf', 50], ['bacon', 20], ['tomate', 60], ['salade', 20], ['yaourt-grec', 20], ['mayonnaise', 7], ['moutarde', 5]],
    e: ['Cuis l’œuf 10 minutes dans l’eau bouillante, puis passe-le sous l’eau froide.', 'Fais dorer le bacon 2 minutes par face. Fais griller le pain.', 'Mélange le yaourt, la mayonnaise et la moutarde. Tartine le pain.', 'Monte les étages : salade, poulet, tomate, puis œuf en rondelles et bacon. Coupe en deux.'],
    k: ['emporter', 'apres'],
  },
  {
    id: 'bo-bun', n: 'Bo bun au bœuf', d: 'Nouilles fraîches, bœuf saisi, herbes', s: R, t: 25, b: 2,
    i: [['rumsteck', 130], ['nouilles-riz', 60], ['concombre', 80], ['carotte', 60], ['pousses-soja', 50], ['salade', 40], ['cacahuetes', 12], ['nuoc-mam', 15], ['citron-vert', 12], ['sucre', 6], ['huile-colza', 6], ['menthe', 4], ['coriandre', 4], ['ail', 3]],
    e: ['Cuis les nouilles 4 minutes dans l’eau bouillante. Rince-les à l’eau froide et égoutte-les.', 'Mélange le nuoc-mam, le citron vert, le sucre, l’ail écrasé et 3 c. à soupe d’eau.', 'Râpe la carotte, émince le concombre et la salade.', 'Coupe le bœuf en fines lamelles et saisis-le 2 minutes dans l’huile, à feu très vif.', 'Dresse la salade, les nouilles, les légumes, le bœuf, les herbes et les cacahuètes. Verse la sauce.'],
    k: ['apres'],
  },
  {
    id: 'boeuf-carottes', n: 'Bœuf carottes', d: 'Mijoté tout doucement', s: R, t: 150, b: 2,
    i: [['boeuf-braiser', 150], ['carotte', 220], ['pdt', 170], ['oignon', 70], ['concentre-tomate', 10], ['huile-olive', 8], ['farine', 5], ['bouillon', 5], ['ail', 4], ['persil', 3], ['thym', 1]],
    e: ['Coupe le bœuf en gros cubes et fais-le dorer 8 minutes à l’huile dans une cocotte. Réserve-le.', 'Fais revenir l’oignon émincé 5 minutes. Remets le bœuf, saupoudre de farine et remue 1 minute.', 'Ajoute les carottes en rondelles, le concentré, l’ail, le thym et le bouillon. Couvre d’eau à hauteur.', 'Couvre et laisse mijoter 1 heure 30 à feu très doux.', 'Ajoute les pommes de terre en morceaux et cuis encore 30 minutes. Parsème de persil.'],
    k: ['batch', 'apres'], m: [10, 4], x: 'Fais-en pour deux jours : réchauffé, c’est encore meilleur.',
  },
  {
    id: 'pot-au-feu', n: 'Pot-au-feu', d: 'Une viande fondante et cinq légumes', s: R, t: 180, b: 2,
    i: [['boeuf-braiser', 160], ['pdt', 200], ['carotte', 120], ['poireau', 120], ['navet', 100], ['oignon', 40], ['moutarde', 10], ['cornichons', 16], ['bouillon', 10], ['thym', 1]],
    e: ['Mets la viande dans une grande marmite et couvre-la d’eau froide. Porte à ébullition et retire la mousse.', 'Ajoute l’oignon, le thym et le bouillon. Couvre et laisse cuire 2 heures à petits bouillons.', 'Ajoute les carottes, les navets et les poireaux en tronçons. Cuis encore 25 minutes.', 'Ajoute les pommes de terre et cuis encore 25 minutes.', 'Sers avec un peu de bouillon, la moutarde et les cornichons.'],
    k: ['batch', 'leger'], m: [10, 3], x: 'Garde le reste de bouillon : c’est une soupe prête pour demain.',
  },
  {
    id: 'hachis-maison', n: 'Hachis parmentier', d: 'Purée maison, bœuf et dessus doré', s: R, t: 45, b: 1,
    i: [['boeuf-5', 130], ['pdt', 280], ['oignon', 60], ['carotte', 50], ['lait', 60], ['emmental', 15], ['concentre-tomate', 10], ['beurre', 5], ['huile-olive', 5], ['ail', 2]],
    e: ['Cuis les pommes de terre 20 minutes dans l’eau salée. Écrase-les avec le lait et le beurre.', 'Pendant ce temps, fais revenir l’oignon et la carotte hachés 6 minutes dans l’huile.', 'Ajoute le bœuf, l’ail et le concentré. Cuis 5 minutes en émiettant la viande.', 'Mets la viande dans un plat, couvre de purée et parsème d’emmental.', 'Fais dorer 15 minutes au four à 210 °C.'],
    k: ['four', 'batch', 'apres'],
  },
  {
    id: 'boeuf-stroganoff', n: 'Bœuf Stroganoff', d: 'Champignons, paprika et crème légère', s: R, t: 20, b: 3,
    i: [['rumsteck', 130], ['champignons', 180], ['pates', 65], ['oignon', 60], ['creme-legere', 45], ['moutarde', 6], ['huile-olive', 5], ['paprika', 3], ['persil', 3]],
    e: ['Cuis les pâtes. Coupe le bœuf en lanières, émince l’oignon et les champignons.', 'Saisis le bœuf 2 minutes dans l’huile, à feu vif. Réserve-le.', 'Fais dorer l’oignon et les champignons 8 minutes dans la même poêle.', 'Ajoute le paprika, la moutarde et la crème. Laisse épaissir 2 minutes, puis remets le bœuf.', 'Sers sur les pâtes avec le persil.'],
    k: ['apres'],
  },
  {
    id: 'steak-ecrase', n: 'Steak haché et écrasé de pommes de terre', d: 'Le repas simple qui fait le travail', s: R, t: 25, b: 1,
    i: [['boeuf-5', 130], ['pdt', 280], ['haricots-verts', 180], ['huile-olive', 10], ['moutarde', 5], ['ail', 2], ['persil', 3]],
    e: ['Coupe les pommes de terre en morceaux et cuis-les 15 minutes dans l’eau salée.', 'Cuis les haricots verts 8 minutes à la vapeur ou à l’eau.', 'Écrase les pommes de terre à la fourchette avec les trois quarts de l’huile et le persil.', 'Cuis le steak 3 minutes par face dans une poêle bien chaude. Réchauffe les haricots avec le reste d’huile et l’ail.', 'Sers avec la moutarde.'],
    k: ['apres'], x: 'Un steak haché se mange cuit à cœur, sans rosé au milieu.',
  },
  {
    id: 'bibimbap', n: 'Bibimbap au bœuf', d: 'Riz, légumes sautés et œuf au plat', s: R, t: 30, b: 2,
    i: [['riz', 65], ['boeuf-5', 90], ['oeuf', 50], ['epinards', 80], ['carotte', 60], ['pousses-soja', 60], ['sauce-soja', 15], ['huile-sesame', 9], ['sriracha', 6], ['sesame', 4], ['ail', 2]],
    e: ['Lance la cuisson du riz. Râpe la carotte.', 'Fais sauter tour à tour la carotte, les pousses de soja et les épinards, 2 minutes chacun, avec un peu d’huile de sésame.', 'Saisis le bœuf avec l’ail et la moitié de la sauce soja, 4 minutes à feu vif.', 'Cuis l’œuf au plat 3 minutes.', 'Dispose tout sur le riz, ajoute la sauce pimentée, le reste de soja et le sésame. Mélange avant de manger.'],
    k: ['apres'],
  },
  {
    id: 'tomates-farcies', n: 'Tomates farcies et riz', d: 'L’été au four', s: R, t: 60, b: 2,
    i: [['tomate', 360], ['boeuf-5', 130], ['riz', 55], ['oignon', 50], ['huile-olive', 9], ['chapelure', 8], ['persil', 5], ['ail', 4], ['thym', 1]],
    e: ['Préchauffe le four à 180 °C. Coupe le chapeau des tomates, vide-les et garde la chair.', 'Mélange le bœuf, l’oignon et l’ail hachés, la chapelure, le persil, du sel et du poivre. Garnis les tomates.', 'Verse le riz cru, la chair des tomates et un verre d’eau dans un plat. Pose les tomates dessus, arrose d’huile et ajoute le thym.', 'Enfourne 45 minutes. Ajoute un peu d’eau si le riz sèche.'],
    k: ['four', 'batch'], m: [6, 9],
  },
  {
    id: 'moussaka', n: 'Moussaka légère', d: 'Aubergines fondantes et gratin doré', s: R, t: 70, b: 2,
    i: [['aubergine', 300], ['boeuf-5', 120], ['tomates-concassees', 150], ['oignon', 50], ['lait', 120], ['emmental', 20], ['pain-complet', 40], ['farine', 10], ['huile-olive', 10], ['ail', 4], ['cannelle', 1]],
    e: ['Préchauffe le four à 200 °C. Coupe l’aubergine en tranches, badigeonne-les avec les deux tiers de l’huile et enfourne 20 minutes.', 'Fais revenir l’oignon et l’ail 5 minutes dans le reste d’huile. Ajoute le bœuf, la cannelle et les tomates, puis laisse mijoter 12 minutes.', 'Délaie la farine dans le lait froid et fais épaissir 4 minutes à feu moyen en fouettant.', 'Alterne les aubergines et la viande dans un plat. Couvre de sauce blanche et d’emmental.', 'Enfourne 25 minutes. Laisse reposer 5 minutes et sers avec le pain.'],
    k: ['four', 'batch'], m: [6, 10],
  },
  {
    id: 'agneau-ratatouille', n: 'Agneau grillé, ratatouille et semoule', d: 'Le Sud dans l’assiette', s: R, t: 45, b: 3,
    i: [['agneau-cru', 140], ['courgette', 130], ['tomates-concassees', 120], ['aubergine', 100], ['poivron', 80], ['oignon', 50], ['semoule', 55], ['huile-olive', 11], ['ail', 4], ['thym', 1]],
    e: ['Coupe tous les légumes en dés.', 'Fais revenir l’oignon, le poivron et l’aubergine 10 minutes dans les trois quarts de l’huile.', 'Ajoute la courgette, les tomates, l’ail et le thym. Couvre et laisse mijoter 20 minutes.', 'Verse le même volume d’eau bouillante que de semoule, couvre 5 minutes et égrène à la fourchette.', 'Saisis l’agneau 3 minutes par face dans le reste d’huile. Laisse-le reposer 3 minutes avant de couper.'],
    k: ['apres'], m: [5, 10],
  },
  {
    id: 'blanquette-veau', n: 'Blanquette de veau légère', d: 'Champignons, carottes, sauce citronnée', s: R, t: 100, b: 3,
    i: [['veau', 150], ['riz', 55], ['carotte', 120], ['champignons', 100], ['poireau', 80], ['oignon', 40], ['creme-legere', 45], ['maizena', 8], ['citron', 8], ['bouillon', 5], ['thym', 1]],
    e: ['Mets le veau en cubes dans une cocotte et couvre-le d’eau froide. Porte à ébullition et retire la mousse.', 'Ajoute l’oignon, le bouillon et le thym. Couvre et laisse mijoter 1 heure à feu doux.', 'Ajoute la carotte et le poireau en rondelles, puis les champignons. Cuis encore 20 minutes. Lance le riz.', 'Prélève deux louches de bouillon dans une casserole. Ajoute la fécule délayée dans la crème et fouette 3 minutes sur le feu.', 'Verse la sauce et le citron sur la viande et les légumes égouttés. Sers avec le riz.'],
    k: ['batch'], m: [10, 4],
  },
  {
    id: 'porc-ananas', n: 'Porc sauté à l’ananas', d: 'Aigre-doux, poivron et riz', s: R, t: 20, b: 2,
    i: [['porc', 150], ['ananas', 130], ['poivron', 100], ['riz', 65], ['oignon', 40], ['sauce-soja', 18], ['concentre-tomate', 10], ['vinaigre', 8], ['huile-colza', 8], ['gingembre', 5], ['maizena', 4]],
    e: ['Lance la cuisson du riz. Coupe le porc en lamelles, le poivron, l’oignon et l’ananas en morceaux.', 'Mélange la sauce soja, le vinaigre, le concentré, la fécule et 4 c. à soupe d’eau.', 'Saisis le porc 4 minutes dans l’huile, à feu vif. Réserve-le.', 'Fais sauter le poivron, l’oignon et le gingembre 4 minutes. Ajoute l’ananas et cuis encore 2 minutes.', 'Remets le porc, verse la sauce et remue 1 minute, jusqu’à ce qu’elle nappe le tout.'],
    k: ['apres'],
  },
  {
    id: 'saucisse-lentilles', n: 'Saucisse lentilles', d: 'Le classique du dimanche soir', s: R, t: 45, b: 1,
    i: [['saucisse', 90], ['lentilles', 65], ['carotte', 100], ['oignon', 60], ['moutarde', 8], ['bouillon', 5], ['ail', 4], ['persil', 3], ['thym', 1]],
    e: ['Fais dorer la saucisse 8 minutes dans une cocotte, sans matière grasse. Réserve-la.', 'Fais revenir l’oignon et la carotte en dés 5 minutes dans la même cocotte.', 'Ajoute les lentilles, l’ail, le thym et le bouillon. Couvre d’eau, deux doigts au-dessus.', 'Couvre et laisse mijoter 25 minutes. Remets la saucisse pour les 10 dernières minutes.', 'Mélange la moutarde et le persil aux lentilles avant de servir.'],
    k: ['batch'], m: [9, 4],
  },
  {
    id: 'rougail-saucisse', n: 'Rougail saucisse', d: 'Tomate et gingembre, comme à La Réunion', s: R, t: 40, b: 1,
    i: [['saucisse', 90], ['riz', 55], ['tomates-concassees', 200], ['oignon', 80], ['haricots-rouges', 60], ['gingembre', 8], ['ail', 4], ['curcuma', 1], ['thym', 1], ['piment', 1]],
    e: ['Coupe la saucisse en rondelles et fais-la dorer 6 minutes sans matière grasse. Jette l’excès de gras.', 'Ajoute l’oignon émincé, l’ail et le gingembre. Cuis 5 minutes.', 'Ajoute les tomates, le curcuma, le thym et le piment. Laisse mijoter 20 minutes à feu doux.', 'Réchauffe les haricots rouges 5 minutes dans un peu de sauce. Sers avec le riz.'],
    k: ['batch'],
  },
  {
    id: 'endives-jambon', n: 'Endives au jambon', d: 'Gratinées, avec une béchamel légère', s: R, t: 50, b: 1,
    i: [['endive', 300], ['jambon', 80], ['lait', 200], ['pdt', 170], ['emmental', 35], ['farine', 14], ['beurre', 8], ['moutarde', 4], ['muscade', 1]],
    e: ['Cuis les endives et les pommes de terre 20 minutes à la vapeur. Presse les endives pour retirer leur eau.', 'Fais fondre le beurre, ajoute la farine et remue 1 minute. Verse le lait froid et fouette 5 minutes, jusqu’à ce que ça épaississe.', 'Ajoute la moutarde, la muscade et la moitié de l’emmental.', 'Roule chaque endive dans du jambon. Range-les dans un plat avec les pommes de terre et nappe de sauce.', 'Ajoute le reste d’emmental et enfourne 20 minutes à 200 °C.'],
    k: ['four'], m: [10, 4],
  },
  {
    id: 'carbonara-maison', n: 'Vraies pâtes à la carbonara', d: 'Œuf, parmesan, poivre, et pas de crème', s: R, t: 15, b: 1,
    i: [['pates', 75], ['oeuf', 100], ['lardons', 40], ['parmesan', 20]],
    e: ['Cuis les pâtes dans l’eau peu salée. Garde un demi-verre d’eau de cuisson.', 'Fais dorer les lardons 5 minutes à feu moyen, sans matière grasse.', 'Bats les œufs avec le parmesan et beaucoup de poivre.', 'Hors du feu, mélange les pâtes, les lardons et les œufs. Ajoute un peu d’eau de cuisson et remue 1 minute, jusqu’à ce que la sauce nappe les pâtes.'],
    k: ['avant'], x: 'Si les œufs coagulent, c’est que la poêle était trop chaude.',
  },
  {
    id: 'piemontaise', n: 'Salade piémontaise', d: 'Pommes de terre, jambon, œuf et cornichons', s: R, t: 30, b: 1,
    i: [['pdt', 250], ['jambon', 80], ['oeuf', 50], ['tomate', 100], ['yaourt-grec', 50], ['salade', 40], ['cornichons', 30], ['mayonnaise', 14], ['moutarde', 6], ['ciboulette', 3]],
    e: ['Cuis les pommes de terre 18 minutes à l’eau. Plonge l’œuf avec elles pour les 10 dernières minutes.', 'Laisse tiédir 10 minutes, puis coupe tout en dés avec le jambon, la tomate et les cornichons.', 'Mélange le yaourt, la mayonnaise, la moutarde et la ciboulette.', 'Assemble et sers sur la salade.'],
    k: ['froid', 'batch', 'emporter'],
  },
  {
    id: 'saumon-laque', n: 'Saumon laqué, riz complet et épinards', d: 'Miel, soja et gingembre', s: R, t: 30, b: 3,
    i: [['saumon', 125], ['riz-complet', 55], ['epinards', 180], ['sauce-soja', 15], ['miel', 8], ['gingembre', 5], ['huile-sesame', 4], ['sesame', 4], ['ail', 2]],
    e: ['Cuis le riz complet. Préchauffe le four à 200 °C.', 'Mélange la sauce soja, le miel, le gingembre et l’ail râpés. Badigeonne le saumon.', 'Enfourne 12 minutes en arrosant une fois avec le reste de sauce.', 'Fais tomber les épinards 3 minutes dans l’huile de sésame.', 'Sers avec le riz et parsème de sésame.'],
    k: ['apres', 'four'],
  },
  {
    id: 'cabillaud-papillote', n: 'Cabillaud en papillote', d: 'Courgette, tomate et citron, sans vaisselle', s: R, t: 30, b: 3,
    i: [['cabillaud', 180], ['semoule', 65], ['courgette', 150], ['tomates-cerises', 120], ['olives', 16], ['echalote', 15], ['citron', 12], ['huile-olive', 11], ['thym', 1]],
    e: ['Préchauffe le four à 200 °C. Coupe la courgette en fines rondelles, l’échalote en lamelles et les tomates en deux.', 'Pose les légumes sur une grande feuille de papier cuisson, puis le poisson. Ajoute les olives, le thym, le citron et l’huile.', 'Ferme bien la papillote et enfourne 18 minutes.', 'Verse le même volume d’eau bouillante que de semoule et couvre 5 minutes. Sers avec tout le jus.'],
    k: ['four', 'leger'],
  },
  {
    id: 'parmentier-poisson', n: 'Parmentier de poisson', d: 'Cabillaud, poireaux et purée gratinée', s: R, t: 45, b: 2,
    i: [['cabillaud', 150], ['pdt', 250], ['poireau', 130], ['lait', 80], ['creme-legere', 20], ['emmental', 20], ['huile-olive', 5], ['beurre', 5], ['moutarde', 4]],
    e: ['Cuis les pommes de terre 20 minutes à l’eau salée. Écrase-les avec le lait et le beurre.', 'Fais fondre le poireau émincé 10 minutes dans l’huile, à couvert.', 'Ajoute la crème, la moutarde et le poisson en morceaux. Cuis 4 minutes, puis effiloche-le.', 'Mets le poisson dans un plat, couvre de purée et d’emmental.', 'Fais dorer 15 minutes au four à 210 °C.'],
    k: ['four', 'batch'],
  },
  {
    id: 'moules-potatoes', n: 'Moules à la crème et potatoes', d: 'Le moules-frites, version four', s: R, t: 40, b: 2,
    i: [['moules-fraiches', 700], ['pdt', 250], ['creme-legere', 45], ['celeri', 40], ['echalote', 25], ['huile-olive', 9], ['persil', 6], ['paprika', 2]],
    e: ['Préchauffe le four à 210 °C. Coupe les pommes de terre en quartiers, mélange-les avec l’huile et le paprika, puis enfourne 30 minutes.', 'Rince les moules. Jette celles qui sont cassées ou qui restent ouvertes quand tu les tapotes.', 'Fais suer l’échalote et le céleri émincés 4 minutes dans une grande marmite avec un fond d’eau.', 'Ajoute les moules, couvre et cuis 5 minutes à feu vif en secouant, jusqu’à ce qu’elles s’ouvrent.', 'Verse la crème et le persil, puis mélange. Ne mange pas les moules restées fermées.'],
    k: ['four'], m: [7, 2],
  },
  {
    id: 'pates-thon', n: 'Pâtes au thon et à la tomate', d: 'Tout vient du placard', s: R, t: 15, b: 1,
    i: [['pates', 80], ['thon', 112], ['tomates-concassees', 180], ['oignon', 40], ['olives', 12], ['huile-olive', 7], ['capres', 6], ['ail', 4], ['persil', 3]],
    e: ['Cuis les pâtes.', 'Fais revenir l’oignon et l’ail 4 minutes dans l’huile.', 'Ajoute les tomates, les olives et les câpres. Laisse mijoter 8 minutes.', 'Émiette le thon dans la sauce, mélange avec les pâtes et ajoute le persil.'],
    k: ['avant', 'emporter'],
  },
  {
    id: 'linguine-crevettes', n: 'Linguine crevettes, courgette et citron', d: 'Fraîches et prêtes en 15 minutes', s: R, t: 15, b: 3,
    i: [['pates', 80], ['crevettes', 150], ['courgette', 160], ['huile-olive', 10], ['citron', 10], ['parmesan', 6], ['ail', 4], ['basilic', 3]],
    e: ['Cuis les pâtes. Garde un peu d’eau de cuisson.', 'Coupe la courgette en rubans avec un économe.', 'Saisis les crevettes et l’ail 3 minutes dans l’huile. Ajoute la courgette et cuis encore 2 minutes.', 'Mélange avec les pâtes, le citron et un peu d’eau de cuisson. Termine avec le parmesan et le basilic.'],
    k: ['avant'],
  },
  {
    id: 'pad-thai-maison', n: 'Pad thaï aux crevettes', d: 'Nouilles de riz, cacahuètes, citron vert', s: R, t: 20, b: 2,
    i: [['nouilles-riz', 60], ['crevettes', 110], ['oeuf', 50], ['pousses-soja', 80], ['cacahuetes', 12], ['nuoc-mam', 15], ['citron-vert', 12], ['miel', 8], ['huile-colza', 8], ['ciboulette', 5], ['ail', 3]],
    e: ['Trempe les nouilles 8 minutes dans l’eau très chaude, puis égoutte-les.', 'Mélange le nuoc-mam, le citron vert et le miel.', 'Saisis les crevettes et l’ail 2 minutes dans l’huile. Pousse-les sur le côté, casse l’œuf et brouille-le.', 'Ajoute les nouilles, la sauce et les pousses de soja. Fais sauter 3 minutes à feu vif.', 'Sers avec les cacahuètes concassées et la ciboulette.'],
    k: ['apres'],
  },
  {
    id: 'maquereau-moutarde', n: 'Maquereau à la moutarde', d: 'Plein d’oméga 3, petit prix', s: R, t: 35, b: 1,
    i: [['maquereau', 130], ['pdt', 230], ['haricots-verts', 150], ['echalote', 15], ['moutarde', 12], ['citron', 8], ['huile-olive', 5], ['persil', 3]],
    e: ['Préchauffe le four à 200 °C. Coupe les pommes de terre en rondelles fines, mélange-les avec l’huile et enfourne 15 minutes.', 'Mélange la moutarde, le citron et l’échalote hachée. Badigeonne le maquereau.', 'Pose le poisson sur les pommes de terre et enfourne encore 12 minutes.', 'Cuis les haricots verts 8 minutes à la vapeur. Sers avec le persil.'],
    k: ['four'],
  },
  {
    id: 'fish-chips', n: 'Fish and chips au four', d: 'Croustillant, sans bain d’huile', s: R, t: 45, b: 2,
    i: [['cabillaud', 150], ['pdt', 220], ['petits-pois', 80], ['oeuf', 50], ['yaourt-grec', 40], ['chapelure', 18], ['cornichons', 10], ['farine', 8], ['huile-olive', 9], ['citron', 8]],
    e: ['Préchauffe le four à 210 °C. Coupe les pommes de terre en frites, mélange-les avec les deux tiers de l’huile et enfourne 15 minutes.', 'Passe le poisson dans la farine, l’œuf battu, puis la chapelure.', 'Pose-le à côté des frites, arrose-le du reste d’huile et enfourne encore 15 minutes.', 'Cuis les petits pois 5 minutes dans l’eau bouillante.', 'Mélange le yaourt, les cornichons hachés et le citron pour la sauce.'],
    k: ['four', 'apres'],
  },
  {
    id: 'nicoise-maison', n: 'Salade niçoise', d: 'Thon, œufs, haricots verts et olives', s: R, t: 25, b: 2,
    i: [['thon', 112], ['pdt', 160], ['tomate', 150], ['haricots-verts', 120], ['oeuf', 100], ['salade', 50], ['olives', 20], ['huile-olive', 11], ['anchois', 8], ['vinaigre', 6], ['basilic', 2]],
    e: ['Cuis les pommes de terre 18 minutes à l’eau. Ajoute les haricots verts pour les 8 dernières minutes.', 'Cuis les œufs 9 minutes dans une autre casserole, puis passe-les sous l’eau froide.', 'Coupe les tomates, les pommes de terre et les œufs en quartiers.', 'Dresse sur la salade avec le thon, les olives et les anchois. Assaisonne d’huile, de vinaigre et de basilic.'],
    k: ['froid', 'emporter', 'apres'], m: [5, 9],
  },
  {
    id: 'salade-crevettes', n: 'Crevettes, pamplemousse et avocat', d: 'Une salade acidulée au quinoa', s: R, t: 20, b: 3,
    i: [['crevettes-cuites', 140], ['pamplemousse', 150], ['quinoa', 50], ['avocat', 70], ['roquette', 40], ['citron-vert', 8], ['huile-olive', 6], ['menthe', 3]],
    e: ['Cuis le quinoa 12 minutes à l’eau bouillante, égoutte-le et laisse-le refroidir.', 'Pèle le pamplemousse à vif et détache les quartiers au-dessus d’un bol pour garder le jus.', 'Coupe l’avocat en tranches.', 'Mélange le tout avec les crevettes, la roquette et la menthe. Assaisonne d’huile, de citron vert et du jus récupéré.'],
    k: ['froid', 'emporter', 'leger'], m: [11, 4], x: 'Le pamplemousse modifie l’effet de certains médicaments. Si tu en prends, mets une orange à la place.',
  },
  {
    id: 'paella-express', n: 'Paëlla express', d: 'Poulet, crevettes et petits pois', s: R, t: 35, b: 2,
    i: [['riz-rond', 70], ['poulet-cuisse', 90], ['crevettes', 80], ['poivron', 80], ['tomates-concassees', 80], ['petits-pois', 60], ['oignon', 40], ['huile-olive', 8], ['bouillon', 5], ['citron', 5], ['ail', 4], ['paprika', 2], ['curcuma', 1]],
    e: ['Fais dorer le poulet en morceaux 6 minutes à l’huile dans une grande poêle.', 'Ajoute l’oignon, le poivron et l’ail. Cuis 5 minutes.', 'Ajoute le riz, le paprika et le curcuma, puis remue 1 minute. Verse les tomates, le bouillon et deux verres et demi d’eau.', 'Laisse cuire 15 minutes à feu moyen sans remuer. Pose les petits pois et les crevettes dessus, puis cuis encore 5 minutes.', 'Couvre et laisse reposer 3 minutes. Sers avec le citron.'],
    k: ['avant'],
  },
  {
    id: 'lasagnes-epinards', n: 'Lasagnes épinards ricotta', d: 'Fondantes, sans béchamel', s: R, t: 50, b: 2,
    i: [['feuilles-lasagnes', 65], ['epinards', 200], ['coulis', 150], ['ricotta', 120], ['mozza-rapee', 40], ['parmesan', 10], ['ail', 2], ['muscade', 1]],
    e: ['Préchauffe le four à 190 °C. Fais tomber les épinards 3 minutes à la poêle avec l’ail, puis presse-les bien.', 'Mélange-les avec la ricotta, la muscade, du sel et du poivre.', 'Dans un plat, alterne le coulis, les lasagnes et la ricotta aux épinards. Termine par du coulis.', 'Couvre de mozzarella et de parmesan. Enfourne 30 minutes.', 'Laisse reposer 5 minutes avant de couper.'],
    k: ['four', 'batch'],
  },
  {
    id: 'risotto-maison', n: 'Risotto aux champignons', d: 'Crémeux, avec petits pois et parmesan', s: R, t: 35, b: 2,
    i: [['riz-rond', 70], ['champignons', 200], ['petits-pois', 80], ['parmesan', 28], ['oignon', 40], ['bouillon', 10], ['beurre', 7], ['huile-olive', 5], ['persil', 3]],
    e: ['Fais chauffer trois verres d’eau avec le bouillon. Fais dorer les champignons 6 minutes dans la moitié de l’huile, puis réserve-les.', 'Fais suer l’oignon haché 3 minutes dans le reste d’huile. Ajoute le riz et remue 1 minute.', 'Verse une louche de bouillon et remue jusqu’à ce qu’elle soit absorbée. Continue louche par louche pendant 18 minutes.', 'Ajoute les petits pois pour les 4 dernières minutes.', 'Hors du feu, ajoute le beurre, le parmesan et les champignons. Couvre 2 minutes, puis parsème de persil.'],
    k: ['avant'],
  },
  {
    id: 'gnocchi-mozza', n: 'Gnocchi poêlés, tomates et mozza', d: 'Dorés dehors, fondants dedans', s: R, t: 15, b: 2,
    i: [['gnocchi', 180], ['tomates-cerises', 150], ['epinards', 80], ['mozzarella', 80], ['huile-olive', 6], ['basilic', 3], ['ail', 2]],
    e: ['Fais dorer les gnocchi 6 minutes dans l’huile, à feu moyen, sans les cuire à l’eau.', 'Ajoute les tomates coupées en deux et l’ail. Cuis 4 minutes, jusqu’à ce que les tomates éclatent.', 'Ajoute les épinards et remue 1 minute.', 'Hors du feu, ajoute la mozzarella en morceaux et le basilic.'],
    k: ['avant'],
  },
  {
    id: 'minestrone', n: 'Minestrone aux haricots blancs', d: 'Une soupe qui fait un repas', s: R, t: 35, b: 1,
    i: [['haricots-blancs', 150], ['tomates-concassees', 150], ['courgette', 100], ['carotte', 80], ['oignon', 50], ['celeri', 40], ['pates', 45], ['parmesan', 20], ['huile-olive', 8], ['bouillon', 5], ['thym', 1]],
    e: ['Fais revenir l’oignon, la carotte et le céleri en petits dés 8 minutes dans l’huile.', 'Ajoute les tomates, la courgette, le thym, le bouillon et trois verres d’eau. Laisse mijoter 15 minutes.', 'Ajoute les pâtes et les haricots rincés. Cuis encore 9 minutes.', 'Sers avec le parmesan.'],
    k: ['batch', 'leger', 'avant'],
  },
  {
    id: 'falafels-maison', n: 'Falafels au four et pita', d: 'Croustillants, sauce au tahini', s: R, t: 40, b: 1,
    i: [['pois-chiches', 180], ['pita', 60], ['concombre', 80], ['tomate', 80], ['oignon', 40], ['salade', 30], ['tahini', 12], ['farine', 12], ['persil', 10], ['citron', 10], ['huile-olive', 7], ['coriandre', 5], ['ail', 4], ['cumin', 3]],
    e: ['Préchauffe le four à 200 °C. Rince les pois chiches et sèche-les bien.', 'Mixe-les par à-coups avec l’oignon, l’ail, les herbes, le cumin et la farine. La pâte doit rester granuleuse.', 'Forme des boulettes, aplatis-les, badigeonne-les d’huile et enfourne 25 minutes en les retournant à mi-cuisson.', 'Fouette le tahini, le citron et 2 c. à soupe d’eau.', 'Garnis la pita avec les crudités, les falafels et la sauce.'],
    k: ['four', 'batch', 'emporter'],
  },
  {
    id: 'buddha-bowl', n: 'Buddha bowl patate douce et pois chiches', d: 'Rôti, coloré, sauce au tahini', s: R, t: 40, b: 1,
    i: [['patate-douce', 180], ['pois-chiches', 130], ['kale', 80], ['betterave', 60], ['quinoa', 30], ['tahini', 12], ['citron', 10], ['huile-olive', 7], ['graines-courge', 6], ['paprika', 2]],
    e: ['Préchauffe le four à 210 °C. Mélange la patate douce en dés et les pois chiches avec l’huile et le paprika, puis enfourne 25 minutes.', 'Cuis le quinoa 12 minutes à l’eau bouillante et égoutte-le.', 'Masse le kale 1 minute avec la moitié du citron et une pincée de sel : il devient tendre.', 'Fouette le tahini, le reste de citron et 2 c. à soupe d’eau.', 'Dresse le tout avec la betterave et les graines de courge, puis verse la sauce.'],
    k: ['four', 'batch'],
  },
  {
    id: 'tofu-cacahuete', n: 'Nouilles, tofu et sauce cacahuète', d: 'Crémeux, relevé, sans produit animal', s: R, t: 20, b: 1,
    i: [['tofu', 130], ['nouilles-riz', 60], ['chou-rouge', 70], ['carotte', 60], ['beurre-cacahuete', 18], ['sauce-soja', 15], ['citron-vert', 8], ['sriracha', 5], ['huile-colza', 4], ['gingembre', 4], ['coriandre', 3]],
    e: ['Cuis les nouilles 4 minutes dans l’eau bouillante. Garde un peu d’eau de cuisson.', 'Fais dorer le tofu en dés 8 minutes dans l’huile, sur toutes les faces.', 'Fouette le beurre de cacahuète, la sauce soja, le citron vert, le gingembre râpé, la sriracha et 3 c. à soupe d’eau chaude.', 'Ajoute la carotte et le chou émincés dans la poêle et fais sauter 2 minutes.', 'Mélange le tout avec les nouilles et la sauce. Ajoute la coriandre.'],
    k: ['avant'],
  },
  {
    id: 'chili-sin-carne', n: 'Chili sin carne', d: 'Haricots, maïs et une pointe de cacao', s: R, t: 35, b: 1,
    i: [['haricots-rouges', 120], ['haricots-noirs', 90], ['tomates-concassees', 200], ['poivron', 80], ['oignon', 60], ['mais', 50], ['riz', 40], ['huile-olive', 8], ['ail', 4], ['cacao', 3], ['cumin', 2], ['paprika', 2], ['piment', 1]],
    e: ['Fais revenir l’oignon et le poivron en dés 6 minutes dans l’huile. Ajoute l’ail et les épices, puis remue 1 minute.', 'Ajoute les tomates, les haricots rincés, le maïs, le cacao et un demi-verre d’eau.', 'Laisse mijoter 20 minutes à feu doux.', 'Pendant ce temps, cuis le riz. Sers bien chaud.'],
    k: ['batch', 'avant'], x: 'Se congèle très bien : fais-en une grande marmite.',
  },
  {
    id: 'salade-grecque', n: 'Salade grecque et pois chiches', d: 'Feta, olives, concombre et pita', s: R, t: 15, b: 1,
    i: [['tomate', 200], ['concombre', 150], ['pois-chiches', 120], ['feta', 60], ['pita', 60], ['oignon-rouge', 25], ['olives', 20], ['huile-olive', 8], ['vinaigre', 6], ['origan', 1]],
    e: ['Coupe les tomates et le concombre en gros morceaux, l’oignon en fines lamelles.', 'Mélange avec les pois chiches rincés, les olives, l’huile, le vinaigre et l’origan.', 'Pose la feta en gros morceaux par-dessus.', 'Fais griller la pita 2 minutes et sers à côté.'],
    k: ['froid', 'emporter'], m: [5, 9],
  },
  {
    id: 'omelette-comte', n: 'Omelette champignons et comté', d: 'Baveuse, avec une salade croquante', s: R, t: 15, b: 1,
    i: [['oeuf', 150], ['champignons', 150], ['salade', 60], ['pain-complet', 60], ['comte', 25], ['huile-olive', 9], ['vinaigre', 5], ['ciboulette', 3]],
    e: ['Fais dorer les champignons émincés 6 minutes dans la moitié de l’huile. Réserve-les.', 'Bats les œufs avec la ciboulette, du sel et du poivre.', 'Verse-les dans la poêle chaude et laisse prendre 2 minutes en ramenant les bords vers le centre.', 'Ajoute les champignons et le comté râpé, plie en deux et cuis encore 1 minute.', 'Sers avec le pain et la salade assaisonnée du reste d’huile et de vinaigre.'],
  },
  {
    id: 'tempeh-laque', n: 'Tempeh laqué, riz complet et pak choï', d: 'Soja fermenté, goût de noisette', s: R, t: 35, b: 2,
    i: [['tempeh', 120], ['pak-choi', 200], ['riz-complet', 60], ['sauce-soja', 18], ['sirop-erable', 8], ['huile-sesame', 7], ['gingembre', 5], ['sesame', 4], ['ail', 2]],
    e: ['Cuis le riz complet.', 'Coupe le tempeh en tranches et fais-les dorer 4 minutes par face dans les deux tiers de l’huile.', 'Mélange la sauce soja, le sirop d’érable, le gingembre et l’ail râpés avec 3 c. à soupe d’eau. Verse sur le tempeh et laisse réduire 2 minutes.', 'Saisis le pak choï coupé en deux 4 minutes dans le reste d’huile, à couvert.', 'Sers avec le riz et le sésame.'],
    k: ['apres'],
  },
  {
    id: 'soupe-pois-casses', n: 'Soupe de pois cassés', d: 'Épaisse, avec des croûtons à l’ail', s: R, t: 55, b: 1,
    i: [['pois-casses', 80], ['carotte', 80], ['oignon', 50], ['pain-complet', 40], ['creme-legere', 20], ['huile-olive', 8], ['bouillon', 5], ['ail', 2], ['thym', 1]],
    e: ['Fais revenir l’oignon et la carotte en dés 5 minutes dans la moitié de l’huile.', 'Ajoute les pois cassés rincés, le thym, le bouillon et quatre verres d’eau.', 'Couvre et laisse mijoter 45 minutes. Remue de temps en temps : ça accroche au fond.', 'Coupe le pain en dés et fais-les dorer 4 minutes avec l’ail et le reste d’huile.', 'Mixe la soupe avec la crème et ajoute les croûtons.'],
    k: ['batch'], m: [10, 4],
  },
  {
    id: 'quesadillas', n: 'Quesadillas haricots et cheddar', d: 'Croustillantes et prêtes en 10 minutes', s: R, t: 10, b: 1,
    i: [['tortilla-petite', 120], ['haricots-noirs', 90], ['poivron', 50], ['mais', 40], ['yaourt-grec', 40], ['cheddar', 30], ['cumin', 1], ['paprika', 1]],
    e: ['Écrase les haricots rincés avec le cumin et le paprika. Coupe le poivron en petits dés.', 'Étale les haricots sur une moitié de chaque tortilla. Ajoute le maïs, le poivron et le cheddar râpé, puis plie.', 'Dore les quesadillas 3 minutes par face à sec, à feu moyen, jusqu’à ce que le fromage fonde.', 'Coupe en triangles et trempe dans le yaourt salé.'],
    k: ['avant'],
  },
  {
    id: 'pizza-maison', n: 'Pizza jambon champignons', d: 'Maison, sur une pâte toute prête', s: R, t: 25, b: 1,
    i: [['pate-pizza', 130], ['coulis', 70], ['mozzarella', 60], ['champignons', 60], ['jambon', 40], ['roquette', 20], ['huile-olive', 3], ['origan', 1]],
    e: ['Préchauffe le four à 240 °C, avec la plaque dedans.', 'Étale la pâte. Couvre-la de coulis et d’origan, puis ajoute les champignons émincés, le jambon et la mozzarella bien égouttée.', 'Glisse la pizza sur la plaque chaude et enfourne 11 minutes.', 'Ajoute la roquette et l’huile à la sortie du four.'],
    k: ['four', 'apres'],
  },
  {
    id: 'ramen-miso', n: 'Ramen miso, tofu et œuf mollet', d: 'Bouillon parfumé et champignons', s: R, t: 20, b: 2,
    i: [['nouilles-oeufs', 65], ['tofu', 90], ['shiitake', 60], ['pousses-soja', 60], ['epinards', 60], ['oeuf', 50], ['miso', 25], ['huile-sesame', 5], ['gingembre', 5], ['ciboulette', 4], ['ail', 2]],
    e: ['Cuis l’œuf 6 minutes dans l’eau bouillante, puis passe-le sous l’eau froide et écale-le.', 'Fais revenir les shiitakés, l’ail et le gingembre 4 minutes dans l’huile de sésame.', 'Verse trois verres d’eau, porte à frémissement et ajoute le tofu en dés. Laisse 5 minutes.', 'Cuis les nouilles 4 minutes à part.', 'Hors du feu, délaie le miso dans le bouillon. Ajoute les nouilles, les épinards et les pousses de soja, puis l’œuf coupé en deux et la ciboulette.'],
    k: ['apres'], x: 'Ne fais pas bouillir le miso : il perd son goût.',
  },
  {
    id: 'couscous-legumes', n: 'Couscous de légumes et pois chiches', d: 'Parfumé, généreux, sans viande', s: R, t: 45, b: 1,
    i: [['pois-chiches', 140], ['semoule', 60], ['courgette', 120], ['carotte', 100], ['navet', 100], ['tomates-concassees', 100], ['oignon', 50], ['raisins-secs', 12], ['huile-olive', 8], ['concentre-tomate', 8], ['bouillon', 5], ['ras-el-hanout', 3], ['coriandre', 3]],
    e: ['Fais revenir l’oignon 4 minutes dans les trois quarts de l’huile. Ajoute le ras el hanout et le concentré, puis remue 1 minute.', 'Ajoute la carotte et le navet en gros morceaux, les tomates, le bouillon et trois verres d’eau. Laisse mijoter 20 minutes.', 'Ajoute la courgette et les pois chiches rincés. Cuis encore 12 minutes.', 'Verse le même volume d’eau bouillante que de semoule, avec les raisins et le reste d’huile. Couvre 5 minutes et égrène.', 'Sers avec beaucoup de bouillon et la coriandre.'],
    k: ['avant', 'batch'],
  },
  {
    id: 'burger-haricots', n: 'Burger végétal aux haricots noirs', d: 'Galette maison et patate douce au four', s: R, t: 40, b: 1,
    i: [['haricots-noirs', 130], ['patate-douce', 120], ['pain-burger', 65], ['tomate', 50], ['avocat', 35], ['avoine', 20], ['oignon', 20], ['salade', 20], ['huile-olive', 7], ['moutarde', 5], ['cumin', 2], ['paprika', 2]],
    e: ['Préchauffe le four à 210 °C. Coupe la patate douce en frites, mélange-les avec la moitié de l’huile et le paprika, puis enfourne 25 minutes.', 'Écrase les haricots rincés avec l’avoine, l’oignon haché, le cumin et la moutarde. Laisse reposer 5 minutes.', 'Forme une galette épaisse et fais-la dorer 5 minutes par face dans le reste d’huile.', 'Fais griller le pain et garnis-le d’avocat écrasé, de salade, de tomate et de la galette.'],
    k: ['four', 'apres'],
  },

  // Collations
  {
    id: 'fromage-blanc-framboises', n: 'Fromage blanc, framboises et amandes', d: 'Léger et bien protéiné', s: ['collation', 'matin'], t: 2, b: 2,
    i: [['fromage-blanc', 200], ['framboises', 80], ['amandes', 12], ['miel', 8]],
    e: ['Verse le fromage blanc dans un bol.', 'Ajoute les framboises, les amandes concassées et le miel.'],
    k: ['froid'],
  },
  {
    id: 'banane-cacahuete', n: 'Banane et beurre de cacahuète', d: 'L’énergie rapide avant de bouger', s: C, t: 2, b: 1,
    i: [['banane', 120], ['beurre-cacahuete', 15]],
    e: ['Coupe la banane en rondelles.', 'Dépose un peu de beurre de cacahuète sur chacune.'],
    k: ['avant', 'froid', 'emporter'],
  },
  {
    id: 'shake-banane', n: 'Shake banane avoine', d: 'Pour récupérer après la séance', s: C, t: 3, b: 2,
    i: [['whey', 30], ['lait', 250], ['banane', 100], ['avoine', 20]],
    e: ['Mets tout dans le blender avec quelques glaçons.', 'Mixe 40 secondes et bois tout de suite.'],
    k: ['apres', 'froid'], x: 'Sans whey, mets 200 g de skyr et moitié moins de lait.',
  },
  {
    id: 'pomme-amandes', n: 'Pomme et amandes', d: 'Dans la poche, partout', s: C, t: 1, b: 1,
    i: [['pomme', 150], ['amandes', 20]],
    e: ['Coupe la pomme en quartiers.', 'Croque-la avec les amandes.'],
    k: ['froid', 'emporter'],
  },
  {
    id: 'houmous-crudites', n: 'Houmous et crudités', d: 'Croquant, avec un peu de pita', s: C, t: 8, b: 1,
    i: [['houmous', 60], ['carotte', 80], ['concombre', 80], ['radis', 40], ['pita', 30]],
    e: ['Coupe la carotte et le concombre en bâtonnets.', 'Fais griller la pita et coupe-la en triangles.', 'Trempe dans l’houmous.'],
    k: ['froid', 'emporter'],
  },
  {
    id: 'galettes-cottage', n: 'Galettes de riz, cottage et tomates', d: 'Salé, frais, très protéiné', s: C, t: 4, b: 1,
    i: [['galette-riz', 24], ['cottage', 150], ['tomates-cerises', 80], ['ciboulette', 2]],
    e: ['Étale le cottage cheese sur les galettes.', 'Ajoute les tomates en rondelles et la ciboulette. Poivre.'],
    k: ['froid', 'apres'],
  },
  {
    id: 'boules-energie', n: 'Boules d’énergie cacao dattes', d: 'Quatre bouchées, sans cuisson', s: C, t: 10, b: 2,
    i: [['dattes', 40], ['avoine', 20], ['puree-amande', 12], ['cacao', 5]],
    e: ['Mixe les dattes dénoyautées avec l’avoine, la purée d’amande et le cacao.', 'Ajoute une cuillère d’eau si la pâte est trop sèche.', 'Roule en petites boules et laisse 15 minutes au frigo.'],
    k: ['avant', 'froid', 'batch', 'emporter'], x: 'Se gardent une semaine au frigo dans une boîte.',
  },
  {
    id: 'oeufs-clementines', n: 'Œufs durs et clémentines', d: 'Simple, efficace, pas cher', s: C, t: 10, b: 1,
    i: [['oeuf', 100], ['clementine', 120]],
    e: ['Cuis les œufs 9 minutes dans l’eau bouillante.', 'Passe-les sous l’eau froide, écale-les, sale et poivre.', 'Mange-les avec les clémentines.'],
    k: ['emporter'], m: [11, 2],
  },
  {
    id: 'mug-cake', n: 'Mug cake au cacao', d: 'Un gâteau en cinq minutes', s: C, t: 5, b: 1,
    i: [['avoine', 30], ['oeuf', 50], ['banane', 60], ['skyr', 50], ['cacao', 7], ['chocolat-noir', 5]],
    e: ['Écrase la banane dans un grand mug. Ajoute l’œuf, l’avoine, le cacao et le skyr, mélange bien.', 'Pose le carré de chocolat au centre.', 'Cuis 1 minute 30 au micro-ondes et attends 1 minute avant de manger.'],
    k: ['apres'],
  },
  {
    id: 'yaourt-kiwi', n: 'Yaourt grec, kiwi et graines', d: 'Vitamine C et bon gras', s: ['collation', 'matin'], t: 3, b: 1,
    i: [['yaourt-grec', 150], ['kiwi', 150], ['graines-courge', 10], ['miel', 5]],
    e: ['Coupe les kiwis en dés.', 'Ajoute-les au yaourt avec les graines et le miel.'],
    k: ['froid'],
  },
  {
    id: 'edamame-sel', n: 'Edamame à la fleur de sel', d: 'L’apéro qui donne des protéines', s: C, t: 5, b: 2,
    i: [['edamame', 150], ['citron-vert', 5]],
    e: ['Plonge les edamame 4 minutes dans l’eau bouillante.', 'Égoutte, ajoute la fleur de sel et un peu de citron vert.'],
  },
  {
    id: 'riz-au-lait', n: 'Riz au lait à la cannelle', d: 'Le dessert de grand-mère, moins sucré', s: C, t: 30, b: 1,
    i: [['riz', 30], ['lait', 260], ['sucre', 6], ['cannelle', 1]],
    e: ['Porte le lait à frémissement, verse le riz rincé.', 'Cuis 25 minutes à feu très doux en remuant souvent.', 'Ajoute le sucre et la cannelle hors du feu. Mange tiède ou froid.'],
    k: ['avant', 'batch'],
  },
  {
    id: 'tartine-dinde', n: 'Tartine dinde et fromage frais', d: 'Le petit creux salé', s: C, t: 3, b: 1,
    i: [['pain-complet', 40], ['blanc-dinde', 45], ['fromage-frais', 15], ['concombre', 30]],
    e: ['Fais griller le pain et tartine le fromage frais.', 'Ajoute la dinde et le concombre en rondelles. Poivre.'],
    k: ['froid', 'apres'],
  },
  {
    id: 'mousse-cacao', n: 'Mousse de skyr au cacao', d: 'Le goût du chocolat, plein de protéines', s: C, t: 5, b: 1,
    i: [['skyr', 180], ['cacao', 8], ['miel', 10], ['framboises', 60], ['chocolat-noir', 5]],
    e: ['Fouette le skyr, le cacao et le miel 1 minute, jusqu’à ce que ce soit lisse.', 'Ajoute les framboises et râpe le chocolat par-dessus.'],
    k: ['apres', 'froid'], x: 'Encore meilleure après 30 minutes au frais.',
  },
  {
    id: 'gouter-chocolat', n: 'Pain, chocolat noir et verre de lait', d: 'Le goûter de toujours', s: C, t: 2, b: 1,
    i: [['baguette', 50], ['chocolat-noir', 20], ['lait', 200]],
    e: ['Ouvre le pain et glisse le chocolat dedans.', 'Sers avec le verre de lait.'],
    k: ['avant', 'froid'], x: 'Passe le pain 2 minutes au four pour faire fondre le chocolat.',
  },
  {
    id: 'lassi-mangue', n: 'Lassi à la mangue', d: 'Doux, frais, prêt en 3 minutes', s: C, t: 3, b: 1,
    i: [['yaourt', 200], ['mangue', 130], ['lait', 60], ['miel', 6]],
    e: ['Coupe la mangue en morceaux.', 'Mixe tout avec quelques glaçons, 1 minute.'],
    k: ['froid', 'avant'],
  },
  {
    id: 'tzatziki-pita', n: 'Tzatziki et pita grillée', d: 'Concombre, yaourt et menthe', s: C, t: 10, b: 1,
    i: [['yaourt-grec', 130], ['concombre', 120], ['pita', 60], ['huile-olive', 4], ['citron', 4], ['menthe', 2], ['ail', 1]],
    e: ['Râpe le concombre, sale-le et presse-le entre tes mains pour retirer l’eau.', 'Mélange-le au yaourt avec l’ail écrasé, le citron, la menthe ciselée et l’huile.', 'Fais griller la pita 2 minutes et coupe-la en triangles.'],
    k: ['froid', 'emporter'],
  },
  {
    id: 'roules-jambon', n: 'Roulés de jambon au fromage frais', d: 'Salé, rapide, rassasiant', s: C, t: 5, b: 1,
    i: [['jambon', 80], ['fromage-frais', 24], ['cornichons', 20], ['pain-seigle', 40]],
    e: ['Tartine le jambon de fromage frais.', 'Pose un cornichon au bord et roule serré.', 'Coupe en tronçons et mange avec le pain de seigle.'],
    k: ['froid', 'emporter', 'apres'],
  },
  {
    id: 'pois-chiches-grilles', n: 'Pois chiches croustillants', d: 'Au four, à la place des chips', s: C, t: 35, b: 1,
    i: [['pois-chiches', 130], ['huile-olive', 6], ['paprika', 2], ['cumin', 1]],
    e: ['Préchauffe le four à 200 °C. Rince les pois chiches et sèche-les très bien dans un torchon.', 'Mélange-les avec l’huile, les épices et du sel. Étale-les sur une plaque sans les superposer.', 'Enfourne 30 minutes en secouant la plaque à mi-cuisson.', 'Laisse refroidir 5 minutes : ils durcissent en refroidissant.'],
    k: ['four', 'batch', 'emporter'],
  },
  {
    id: 'barres-avoine', n: 'Barres avoine, abricot et amandes', d: 'À glisser dans le sac de sport', s: C, t: 25, b: 1,
    i: [['avoine', 30], ['abricots-secs', 20], ['amandes', 10], ['miel', 12], ['beurre-cacahuete', 8]],
    e: ['Préchauffe le four à 170 °C. Coupe les abricots en petits dés et concasse les amandes.', 'Chauffe le miel et le beurre de cacahuète 1 minute. Mélange avec tout le reste.', 'Tasse fort dans un petit moule tapissé de papier cuisson, sur 2 cm d’épaisseur.', 'Enfourne 15 minutes. Laisse refroidir complètement avant de couper.'],
    k: ['avant', 'four', 'batch', 'emporter'], x: 'Fais-en 5 fois plus d’un coup : elles se gardent une semaine dans une boîte.',
  },
  {
    id: 'cookies-banane', n: 'Cookies banane avoine', d: 'Quatre ingrédients, un seul saladier', s: C, t: 20, b: 1,
    i: [['banane', 100], ['avoine', 40], ['chocolat-noir', 10], ['noix', 8]],
    e: ['Préchauffe le four à 180 °C. Écrase la banane à la fourchette.', 'Ajoute l’avoine, le chocolat et les noix concassés. Mélange.', 'Forme de petits tas aplatis sur une plaque et enfourne 13 minutes.', 'Laisse refroidir 5 minutes avant de les décoller.'],
    k: ['avant', 'four', 'batch', 'emporter'], x: 'Plus la banane est mûre, plus c’est sucré.',
  },
  {
    id: 'poire-comte', n: 'Poire, comté et noix', d: 'Un fruit, un fromage, rien d’autre', s: C, t: 2, b: 1,
    i: [['poire', 160], ['comte', 30], ['noix', 8]],
    e: ['Coupe la poire en quartiers et le comté en bâtonnets.', 'Mange-les ensemble, avec les noix.'],
    k: ['froid', 'emporter'], m: [8, 3],
  },
  {
    id: 'tomates-mozza', n: 'Tomates cerises, mozza et basilic', d: 'Une petite salade d’été', s: C, t: 5, b: 2,
    i: [['mozzarella', 60], ['tomates-cerises', 150], ['pain-complet', 20], ['huile-olive', 4], ['basilic', 2]],
    e: ['Coupe les tomates en deux et la mozzarella en dés.', 'Ajoute l’huile, le basilic, du sel et du poivre. Mange avec le pain.'],
    k: ['froid', 'emporter'], m: [5, 9],
  },
  {
    id: 'chocolat-maison', n: 'Chocolat chaud maison', d: 'Épais, avec du vrai chocolat', s: C, t: 8, b: 1,
    i: [['lait', 250], ['chocolat-noir', 15], ['cacao', 5], ['sucre', 5], ['maizena', 3]],
    e: ['Délaie la fécule, le cacao et le sucre dans un peu de lait froid.', 'Chauffe le reste du lait avec le chocolat en morceaux, à feu doux.', 'Verse le mélange au cacao et fouette 3 minutes, jusqu’à ce que ça épaississe.'],
    k: ['avant'], m: [10, 3],
  },
  {
    id: 'dattes-amande', n: 'Dattes à la purée d’amande', d: 'Dense et sucré, bien avant l’effort', s: C, t: 4, b: 2,
    i: [['dattes', 50], ['puree-amande', 15]],
    e: ['Ouvre les dattes et retire les noyaux.', 'Garnis-les de purée d’amande et ajoute une pincée de sel.'],
    k: ['avant', 'froid', 'emporter'],
  },
]
