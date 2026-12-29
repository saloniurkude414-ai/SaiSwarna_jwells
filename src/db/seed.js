const db = require('./database');
const env = require('../config/env');
const { hashPassword } = require('../middleware/auth');

const SEED_PRODUCTS = [
  {
    name: 'Lakshmi Lotus Temple Haar',
    slug: 'lakshmi-lotus-temple-haar',
    category: 'necklaces',
    purity: '22K (916)',
    weight_grams: 68.4,
    price_estimate: 589000,
    making_style: 'Temple Nakshi Gold',
    sku: 'SS-NCK-101',
    short_description: 'Hand-sculpted 22K BIS hallmarked long temple haar adorned with sacred lotus medallions and solid gold bead drops.',
    description: 'Crafted by fourth-generation master goldsmiths, the Lakshmi Lotus Temple Haar embodies timeless South Indian temple artistry. Every link is formed from pure 22K (916) BIS hallmarked yellow gold with deep repoussé relief work, antique matte gold finishing, and finely suspended gold ghungroo clusters. Designed purely in solid gold with zero stones, it drapes effortlessly across bridal silk sarees and heirloom festive attire.',
    image_url: '/images/prod-lakshmi-haar.webp',
    gallery_images: ['/images/prod-lakshmi-haar.webp', '/images/gal-bridal-collar.webp', '/images/gal-pendant-lotus.webp'],
    image_alt: '22K pure gold Lakshmi Lotus Temple Haar necklace by SaiSwarna Jewellers',
    badge: 'Signature Heirloom',
    featured: 1,
    in_stock: 1,
    meta_title: 'Lakshmi Lotus Temple Haar | 22K Gold Necklace | SaiSwarna Jewellers',
    meta_description: 'Shop the handcrafted 22K BIS hallmarked Lakshmi Lotus Temple Haar in pure antique yellow gold at SaiSwarna Jewellers. Traditional temple nakshi craftsmanship.'
  },
  {
    name: 'Rajwada Kasu Coin Necklace',
    slug: 'rajwada-kasu-coin-necklace',
    category: 'necklaces',
    purity: '22K (916)',
    weight_grams: 52.8,
    price_estimate: 454000,
    making_style: 'Antique Kasu Mala',
    sku: 'SS-NCK-102',
    short_description: 'Classic overlapping coin necklace forged in luminous 22K solid gold with finely milled heritage borders.',
    description: 'Inspired by royal treasury ornaments, our Rajwada Kasu Coin Necklace features tightly shingled solid 22K gold coins stamped with lotus motifs. Each coin is hand-burnished for a warm antique lustre and linked with flexible articulated joints that contour gracefully around the collarbone. Ideal for weddings, muhurtham ceremonies, and multi-generational heirloom collections.',
    image_url: '/images/prod-rajwada-kasu.webp',
    gallery_images: ['/images/prod-rajwada-kasu.webp', '/images/gal-bridal-collar.webp', '/images/prod-lakshmi-haar.webp'],
    image_alt: 'Antique 22K solid gold Rajwada Kasu coin necklace from SaiSwarna Jewellers',
    badge: 'Bestseller',
    featured: 1,
    in_stock: 1,
    meta_title: 'Rajwada Kasu Coin Necklace | 22K Gold Kasu Mala | SaiSwarna Jewellers',
    meta_description: 'Explore our authentic 22K BIS hallmarked Rajwada Kasu Coin Necklace crafted purely in solid yellow gold at SaiSwarna Jewellers.'
  },
  {
    name: 'Suvarna Mugappu Rope Chain',
    slug: 'suvarna-mugappu-rope-chain',
    category: 'chains',
    purity: '22K (916)',
    weight_grams: 28.5,
    price_estimate: 238000,
    making_style: 'Hand-Twisted Solid Gold',
    sku: 'SS-CHN-201',
    short_description: 'Lustrous hand-twisted 22K gold rope chain crafted with reinforced box clasp for enduring everyday elegance.',
    description: 'Designed for effortless grace from dawn rituals to evening gatherings, the Suvarna Mugappu Rope Chain weaves twin ribbons of pure 22K yellow gold into a dense, fluid silhouette. Its precision-milled links catch warm light from every angle while resisting kinking and daily wear. Finished with a traditional secure S-hook lock and HUID hallmark stamp.',
    image_url: '/images/prod-mugappu-chain.webp',
    gallery_images: ['/images/prod-mugappu-chain.webp', '/images/gal-gold-chain-macro.webp', '/images/gal-chain-studio.webp'],
    image_alt: '22K pure gold Suvarna Mugappu rope chain by SaiSwarna Jewellers',
    badge: 'Everyday Classic',
    featured: 1,
    in_stock: 1,
    meta_title: 'Suvarna Mugappu 22K Gold Rope Chain | SaiSwarna Jewellers',
    meta_description: 'Discover the hand-twisted 22K BIS hallmarked Suvarna Mugappu gold rope chain. Durable solid gold artistry exclusively at SaiSwarna Jewellers.'
  },
  {
    name: 'Kalinga Box Link Gold Chain',
    slug: 'kalinga-box-link-gold-chain',
    category: 'chains',
    purity: '22K (916)',
    weight_grams: 18.2,
    price_estimate: 152500,
    making_style: 'Heritage Machine & Hand Polish',
    sku: 'SS-CHN-202',
    short_description: 'Refined interlocking box-link chain in high-polish 22K yellow gold suited for men and women.',
    description: 'The Kalinga Box Link Gold Chain balances minimal contemporary poise with unmistakable solid gold substance. Each squared link is chamfered and mirror-buffed to radiate rich warm yellow brilliance without snagging fine silk or cotton weaves. Wear it solo for understated poise or pair it with a sculpted solid gold lotus pendant.',
    image_url: '/images/prod-kalinga-chain.webp',
    gallery_images: ['/images/prod-kalinga-chain.webp', '/images/gal-chain-cream.webp', '/images/gal-chain-studio.webp'],
    image_alt: '22K solid gold Kalinga box link chain by SaiSwarna Jewellers',
    badge: 'Unisex Design',
    featured: 0,
    in_stock: 1,
    meta_title: 'Kalinga Box Link 22K Gold Chain | SaiSwarna Jewellers',
    meta_description: 'Shop the high-polish 22K BIS hallmarked Kalinga box link chain in pure yellow gold for daily wear and gifting at SaiSwarna Jewellers.'
  },
  {
    name: 'Mayura Bell Gold Jhumkas',
    slug: 'mayura-bell-gold-jhumkas',
    category: 'earrings',
    purity: '22K (916)',
    weight_grams: 22.6,
    price_estimate: 194500,
    making_style: 'Granulated Filigree Gold',
    sku: 'SS-EAR-301',
    short_description: 'Sculpted temple-style 22K gold bell jhumkas accented with peacock studs and dancing gold droplet fringes.',
    description: 'A celebration of rhythmic Indian artistry, the Mayura Bell Gold Jhumkas pair delicately chased peacock studs with deep lotus-ribbed bell domes. Tiny solid gold granules line every ridge, catching lamplight with subtle movement as the hand-strung gold bead fringe chimes softly. Engineered for balanced weight distribution and secure screw-back comfort.',
    image_url: '/images/prod-mayura-jhumka.webp',
    gallery_images: ['/images/prod-mayura-jhumka.webp', '/images/gal-jhumka-portrait.webp', '/images/gal-jhumka-bali.webp'],
    image_alt: '22K pure gold Mayura bell jhumka earrings by SaiSwarna Jewellers',
    badge: 'Signature Piece',
    featured: 1,
    in_stock: 1,
    meta_title: 'Mayura Bell Gold Jhumkas | 22K Earrings | SaiSwarna Jewellers',
    meta_description: 'Admire the handcrafted 22K BIS hallmarked Mayura Bell Gold Jhumkas with peacock motifs and solid gold drops at SaiSwarna Jewellers.'
  },
  {
    name: 'Kamala Chandbali Gold Earrings',
    slug: 'kamala-chandbali-gold-earrings',
    category: 'earrings',
    purity: '22K (916)',
    weight_grams: 19.4,
    price_estimate: 166800,
    making_style: 'Antique Repoussé Gold',
    sku: 'SS-EAR-302',
    short_description: 'Crescent-moon 22K solid gold chandbali earrings detailed with open filigree petals and warm matte burnishing.',
    description: 'Drawing from classic Rajputana crescent silhouettes, our Kamala Chandbali Gold Earrings frame the face in radiant pure yellow gold. Fine hand-sawed lotus jaali work lends airy lightness despite their sculptural presence, crowned by rhythmic hanging gold buds. Zero stones, zero plating—only authentic 916 BIS hallmarked gold craftsmanship.',
    image_url: '/images/prod-kamala-chandbali.webp',
    gallery_images: ['/images/prod-kamala-chandbali.webp', '/images/gal-jhumka-bali.webp', '/images/prod-mayura-jhumka.webp'],
    image_alt: '22K pure gold Kamala Chandbali earrings crafted by SaiSwarna Jewellers',
    badge: 'Festive Edit',
    featured: 0,
    in_stock: 1,
    meta_title: 'Kamala Chandbali 22K Gold Earrings | SaiSwarna Jewellers',
    meta_description: 'Buy antique sculpted 22K BIS hallmarked Kamala Chandbali earrings crafted in pure yellow gold at SaiSwarna Jewellers.'
  },
  {
    name: 'Padma Nakshi Bridal Kada Pair',
    slug: 'padma-nakshi-bridal-kada-pair',
    category: 'bangles',
    purity: '22K (916)',
    weight_grams: 64.0,
    price_estimate: 548000,
    making_style: 'Deep Nakshi Carving',
    sku: 'SS-BNG-401',
    short_description: 'Matched pair of broad 22K solid gold screw-clasp kadas sculpted with deep lotus and vine relief.',
    description: 'Symbolizing eternal prosperity, the Padma Nakshi Bridal Kada Pair displays extraordinary high-relief gold carving around its entire circumference. Blooming lotus blossoms entwine seamlessly with traditional beaded borders, set over a richly burnished antique ground. Precision screw-hinge locks make these heirloom bangles effortless to slip on and secure.',
    image_url: '/images/prod-padma-kada.webp',
    gallery_images: ['/images/prod-padma-kada.webp', '/images/gal-bangles-stack.webp', '/images/gal-bangles-henna.webp'],
    image_alt: '22K pure gold Padma Nakshi bridal kada bangle pair by SaiSwarna Jewellers',
    badge: 'Bridal Choice',
    featured: 1,
    in_stock: 1,
    meta_title: 'Padma Nakshi Bridal Kada Pair | 22K Gold Bangles | SaiSwarna Jewellers',
    meta_description: 'Explore our matched pair of 22K BIS hallmarked Padma Nakshi solid gold bridal kadas featuring deep lotus relief at SaiSwarna Jewellers.'
  },
  {
    name: 'Madurai Filigree Gold Bangles',
    slug: 'madurai-filigree-gold-bangles',
    category: 'bangles',
    purity: '22K (916)',
    weight_grams: 42.5,
    price_estimate: 359000,
    making_style: 'Fine Cutwork Gold',
    sku: 'SS-BNG-402',
    short_description: 'Set of four slender 22K gold bangles enriched with hand-engraved floral waves and beveled gold rims.',
    description: 'Crafted to shimmer in a harmonious stack or grace the wrist as delicate solo accents, the Madurai Filigree Gold Bangles showcase finely etched lotus-wave patterns along thick beveled rims. Built with reinforced inner gold walls for lasting roundness, these timeless 916 bangles transition seamlessly from festive mornings to intimate family milestones.',
    image_url: '/images/prod-madurai-bangles.webp',
    gallery_images: ['/images/prod-madurai-bangles.webp', '/images/gal-bangles-shimmer.webp', '/images/gal-gold-box.webp'],
    image_alt: 'Set of 22K gold Madurai filigree bangles from SaiSwarna Jewellers',
    badge: 'Set of 4',
    featured: 0,
    in_stock: 1,
    meta_title: 'Madurai Filigree 22K Gold Bangles | SaiSwarna Jewellers',
    meta_description: 'Shop the set of four 22K BIS hallmarked Madurai Filigree solid gold bangles with hand-engraved motifs at SaiSwarna Jewellers.'
  },
  {
    name: 'Aishwarya Lotus Signet Ring',
    slug: 'aishwarya-lotus-signet-ring',
    category: 'rings',
    purity: '22K (916)',
    weight_grams: 9.8,
    price_estimate: 84200,
    making_style: 'Sculpted Solid Gold',
    sku: 'SS-RNG-501',
    short_description: 'Regal 22K yellow gold statement ring featuring a carved blooming lotus motif framed by beaded filigree.',
    description: 'The Aishwarya Lotus Signet Ring distills centuries of Indian floral iconography into a sculptural everyday statement. Forged entirely from solid 22K BIS hallmarked gold, its high-relief lotus crown rests atop a comfort-fit tapered shank with softly chamfered edges. Hand-finished with subtle satin petals and gleaming gold highlights.',
    image_url: '/images/prod-aishwarya-ring.webp',
    gallery_images: ['/images/prod-aishwarya-ring.webp', '/images/gal-gold-ring-white.webp', '/images/gal-gold-showcase.webp'],
    image_alt: '22K pure gold Aishwarya lotus signet ring by SaiSwarna Jewellers',
    badge: 'New Arrival',
    featured: 1,
    in_stock: 1,
    meta_title: 'Aishwarya Lotus 22K Gold Ring | SaiSwarna Jewellers',
    meta_description: 'Discover the sculpted 22K BIS hallmarked Aishwarya Lotus Signet Ring crafted purely in solid yellow gold at SaiSwarna Jewellers.'
  },
  {
    name: 'Surya Carved Mens Gold Ring',
    slug: 'surya-carved-mens-gold-ring',
    category: 'rings',
    purity: '22K (916)',
    weight_grams: 12.4,
    price_estimate: 106500,
    making_style: 'Satin & Mirror Polish',
    sku: 'SS-RNG-502',
    short_description: 'Distinguished 22K solid gold men’s band sculpted with linear sunburst ridges and matte heritage accents.',
    description: 'Commanding yet understated, the Surya Carved Men’s Gold Ring combines architectural geometry with substantial 916 gold weight. Recessed satin channels frame bold mirror-polished sunburst motifs, creating subtle contrast in pure yellow gold with zero stones. Engineered with an ergonomic rounded interior for all-day comfort.',
    image_url: '/images/prod-surya-ring.webp',
    gallery_images: ['/images/prod-surya-ring.webp', '/images/gal-gold-ring-white.webp', '/images/gal-gold-showcase.webp'],
    image_alt: '22K solid gold Surya carved mens ring by SaiSwarna Jewellers',
    badge: 'Gents Classic',
    featured: 0,
    in_stock: 1,
    meta_title: 'Surya Carved Mens 22K Gold Ring | SaiSwarna Jewellers',
    meta_description: 'Browse the bold 22K BIS hallmarked Surya Carved Men’s Gold Ring in pure yellow gold at SaiSwarna Jewellers.'
  },
  {
    name: 'Shubh Mangal Vati Mangalsutra',
    slug: 'shubh-mangal-vati-mangalsutra',
    category: 'mangalsutra',
    purity: '22K (916)',
    weight_grams: 26.8,
    price_estimate: 229000,
    making_style: 'Traditional Maharashtrian Gold',
    sku: 'SS-MNG-601',
    short_description: 'Sacred dual-strand black bead mangalsutra anchored by sculpted 22K solid gold twin vati cups and lotus crest.',
    description: 'Honouring timeless marital traditions, the Shubh Mangal Vati Mangalsutra unites delicate black auspicious beads with hand-formed 22K solid gold chainwork and twin domed vati pendants. Each gold cup is intricately hand-chased with concentric lotus ridges and joined beneath a finely engraved central bead. Exclusively pure gold with no diamonds or synthetic stones.',
    image_url: '/images/prod-shubh-mangalsutra.webp',
    gallery_images: ['/images/prod-shubh-mangalsutra.webp', '/images/gal-mangal-guj.webp', '/images/prod-kalyani-mangalsutra.webp'],
    image_alt: '22K pure gold Shubh Mangal Vati mangalsutra by SaiSwarna Jewellers',
    badge: 'Sacred Classic',
    featured: 1,
    in_stock: 1,
    meta_title: 'Shubh Mangal Vati 22K Gold Mangalsutra | SaiSwarna Jewellers',
    meta_description: 'Shop the traditional 22K BIS hallmarked Shubh Mangal Vati gold mangalsutra crafted with pure yellow gold cups at SaiSwarna Jewellers.'
  },
  {
    name: 'Kalyani Lotus Gold Mangalsutra',
    slug: 'kalyani-lotus-gold-mangalsutra',
    category: 'mangalsutra',
    purity: '22K (916)',
    weight_grams: 18.6,
    price_estimate: 159500,
    making_style: 'Modern Heritage Gold',
    sku: 'SS-MNG-602',
    short_description: 'Graceful everyday 22K gold mangalsutra featuring a blooming solid gold lotus medallion and fine black beads.',
    description: 'Crafted for modern brides who cherish ancestral meaning, the Kalyani Lotus Gold Mangalsutra pairs a sleek single-strand gold and black bead chain with our signature openwork lotus medallion. Lightweight enough for everyday grace yet rich with pure 22K gold warmth, it secures neatly with a hallmark-stamped lobster clasp.',
    image_url: '/images/prod-kalyani-mangalsutra.webp',
    gallery_images: ['/images/prod-kalyani-mangalsutra.webp', '/images/gal-mangal-guj.webp', '/images/prod-shubh-mangalsutra.webp'],
    image_alt: '22K pure gold Kalyani lotus medallion mangalsutra by SaiSwarna Jewellers',
    badge: 'Daily Elegance',
    featured: 0,
    in_stock: 1,
    meta_title: 'Kalyani Lotus 22K Gold Mangalsutra | SaiSwarna Jewellers',
    meta_description: 'Discover the graceful 22K BIS hallmarked Kalyani Lotus Gold Mangalsutra designed for daily elegance at SaiSwarna Jewellers.'
  },
  {
    name: 'Maharani Royal Bridal Gold Set',
    slug: 'maharani-royal-bridal-gold-set',
    category: 'bridal',
    purity: '22K (916)',
    weight_grams: 148.5,
    price_estimate: 1278000,
    making_style: 'Master Bridal Nakshi',
    sku: 'SS-BRD-701',
    short_description: 'Heirloom bridal gold ensemble uniting a royal choker, layered rani haar, temple jhumkas and sculpted maang tikka.',
    description: 'The pinnacle of the SaiSwarna atelier, the Maharani Royal Bridal Gold Set is a coordinated four-piece pure gold trousseau created over 220 artisan hours. Intricately sculpted Lakshmi medallions, lotus petal borders, and antique matte burnishing unite the choker, long rani haar, bell jhumkas, and central maang tikka in unmistakable 22K (916) BIS hallmarked splendor.',
    image_url: '/images/prod-maharani-bridal.webp',
    gallery_images: ['/images/prod-maharani-bridal.webp', '/images/hero-bridal-model.webp', '/images/gal-bridal-collar.webp'],
    image_alt: '22K pure gold Maharani Royal bridal jewellery set by SaiSwarna Jewellers',
    badge: 'Couture Bridal',
    featured: 1,
    in_stock: 1,
    meta_title: 'Maharani Royal Bridal Gold Set | 22K Wedding Jewellery | SaiSwarna Jewellers',
    meta_description: 'Reserve a private viewing for the heirloom 22K BIS hallmarked Maharani Royal Bridal Gold Set exclusively at SaiSwarna Jewellers.'
  },
  {
    name: 'Devayani Heritage Bridal Trousseau',
    slug: 'devayani-heritage-bridal-trousseau',
    category: 'bridal',
    purity: '22K (916)',
    weight_grams: 112.0,
    price_estimate: 964000,
    making_style: 'South Indian Heritage Gold',
    sku: 'SS-BRD-702',
    short_description: 'Complete pure yellow gold muhurtham bridal suite featuring broad manga mala, matching choker and gold ear drops.',
    description: 'Curated for traditional muhurtham rituals, the Devayani Heritage Bridal Trousseau weaves iconic paisley mango motifs across a broad collar choker and flowing long haar, accompanied by harmonious gold jhumkas. Forged exclusively in certified 22K gold with warm heirloom patina, every element balances regal presence with comfortable bridal wearability.',
    image_url: '/images/prod-devayani-bridal.webp',
    gallery_images: ['/images/prod-devayani-bridal.webp', '/images/gal-bride-red.webp', '/images/bridal-banner-2.webp'],
    image_alt: '22K pure gold Devayani heritage bridal trousseau necklace set by SaiSwarna Jewellers',
    badge: 'Bridal Reserve',
    featured: 0,
    in_stock: 1,
    meta_title: 'Devayani Heritage Bridal Gold Trousseau | SaiSwarna Jewellers',
    meta_description: 'Explore the 22K BIS hallmarked Devayani Heritage Bridal Gold Trousseau sculpted purely in yellow gold at SaiSwarna Jewellers.'
  }
];

const SEED_BLOGS = [
  {
    title: '22K vs 24K Gold Jewellery: Choosing the Right Purity for Indian Weddings',
    slug: '22k-vs-24k-gold-jewellery-purity-guide',
    category: 'Gold Guide',
    excerpt: 'Understand karat purity, alloy strength, hallmark stamps, and why 22K (916) gold remains the gold standard for heirloom Indian necklaces, bangles, and bridal sets.',
    author: 'Ananya Deshmukh, Chief Gem & Gold Historian',
    read_time: '6 min read',
    image_url: '/images/bridal-banner-2.webp',
    image_alt: 'Comparison of 22K pure yellow gold bridal necklaces and ornaments',
    meta_title: '22K vs 24K Gold Jewellery Guide | SaiSwarna Jewellers',
    meta_description: 'Learn the key differences between 22K (916) and 24K (999) gold, hallmarking standards, and which gold purity suits Indian bridal necklaces, chains, and bangles.',
    meta_keywords: '22k vs 24k gold, 916 gold purity, indian bridal gold guide, bis hallmarked gold, saiswarna jewellers',
    published: 1,
    content: `
      <p>When families begin curating a wedding trousseau or marking a cherished milestone, one of the very first questions is whether to invest in <strong>24K gold</strong> or <strong>22K (916) gold</strong>. Both celebrate the enduring luminance of pure gold, yet each serves a distinct craft and practical purpose.</p>
      <h2>What Makes 24K Gold Pure—and Why It Is Rarely Used for Intricate Ornaments</h2>
      <p><strong>24K gold (99.9% purity)</strong> is gold in its purest natural form. It radiates a warm, deep saffron-yellow hue prized for sacred coins, bullion bars, and ceremonial gifts. However, because pure gold is naturally soft and malleable, intricate necklaces, delicate filigree bangles, and screw-clasp jhumkas crafted solely in 24K would bend, scratch, or lose their sculpted reliefs under everyday wear.</p>
      <h2>Why 22K (916) Gold Is the Benchmark for Indian Bridal Jewellery</h2>
      <p><strong>22K gold</strong> contains 91.6% pure gold seamlessly alloyed with 8.4% trace metals (typically copper and small amounts of zinc) for structural resilience. That precise balance lets master artisans carve razor-sharp lotus petals, high-relief nakshi deities, articulated kasu links, and durable everyday chains while preserving the unmistakable warmth of traditional Indian yellow gold.</p>
      <ul>
        <li><strong>Bridal Necklaces &amp; Haars:</strong> 22K holds deep temple engraving and keeps layered links supple for hours of ceremonial wear.</li>
        <li><strong>Daily Chains &amp; Bangles:</strong> 22K resists warping and maintains crisp clasp tension through decades of regular use.</li>
        <li><strong>Mangalsutras &amp; Rings:</strong> 22K (or 18K for ultra-sleek contemporary bands) safeguards delicate joints and embossed motifs.</li>
      </ul>
      <h2>Quick Purity Comparison at a Glance</h2>
      <p>Always ask your jeweller for a laser-engraved purity stamp alongside your invoice breakdown separating <em>net gold weight</em>, <em>purity percentage</em>, and <em>making charges</em>. At SaiSwarna Jewellers, every necklace, chain, ring, earring, bangle, and mangalsutra is exclusively BIS Hallmarked with a unique HUID code so your family’s gold carries unquestionable transparency.</p>
    `
  },
  {
    title: 'How to Verify BIS Hallmarking and HUID Codes on Your Gold Jewellery',
    slug: 'how-to-verify-bis-hallmark-huid-gold-jewellery',
    category: 'Buyer Awareness',
    excerpt: 'A practical step-by-step checklist for inspecting the BIS triangular logo, purity grade mark, and 6-character alphanumeric HUID on every gold ornament.',
    author: 'Rajeshwari Kulkarni, Quality Assurance Head',
    read_time: '5 min read',
    image_url: '/images/prod-rajwada-kasu.webp',
    image_alt: 'Close-up of hallmarked 22K gold kasu coin necklace craftsmanship',
    meta_title: 'How to Verify BIS Hallmark & HUID Code on Gold | SaiSwarna Jewellers',
    meta_description: 'Step-by-step guide to verifying BIS Hallmark logos, 916 purity marks, and 6-character HUID numbers on gold jewellery using official checks.',
    meta_keywords: 'bis hallmark gold, huid code verification, 916 gold check, authentic gold jewellery india, gold purity certification',
    published: 1,
    content: `
      <p>Investing in fine gold jewellery is both an emotional tradition and a generational asset decision. Since mandatory hallmarking was introduced by the Bureau of Indian Standards (BIS), every buyer can verify purity objectively in seconds.</p>
      <h2>The Three Essential Marks on Every Certified Gold Ornament</h2>
      <p>Under current BIS regulations, authentic hallmarked gold jewellery carries three laser-etched signs inside the clasp, inner shank, or reverse plate:</p>
      <ol>
        <li><strong>The BIS Standard Logo:</strong> A crisp triangular emblem signifying testing at a BIS-recognised Assaying and Hallmarking Centre.</li>
        <li><strong>Purity / Fineness Grade:</strong> For example, <code>22K916</code> denotes 22-karat gold with 91.6% purity, while <code>18K750</code> signifies 75% pure gold.</li>
        <li><strong>6-Character HUID Code:</strong> A unique alphanumeric Hallmark Unique Identification code assigned individually to that exact piece of jewellery.</li>
      </ol>
      <h2>Checking Your HUID in Under One Minute</h2>
      <p>Open the official BIS Care verification portal or app, select <em>Verify HUID</em>, and enter the six characters stamped on your piece. The registry immediately confirms the jeweller’s registration number, assaying centre name, article category (such as Necklace, Bangle, or Ring), hallmark date, and certified purity.</p>
      <h2>Always Match the Invoice to the Physical Weight</h2>
      <p>Before leaving any showroom, confirm that your tax invoice clearly lists gross weight, net pure gold weight (deducting any black mangalsutra beads or non-gold clasps), karat purity, prevailing gold rate per gram, and artisan making charges. At SaiSwarna Jewellers, every showroom invoice transparently lists full HUID details for complete lifelong confidence.</p>
    `
  },
  {
    title: 'The Complete Indian Bridal Gold Trousseau Checklist: Necklaces to Mangalsutra',
    slug: 'indian-bridal-gold-trousseau-checklist',
    category: 'Bridal Styling',
    excerpt: 'From a sculpted collarbone choker and long rani haar to heirloom kadas and sacred mangalsutra, discover how to balance classic gold silhouettes for your wedding.',
    author: 'Meera Iyer, Bridal Stylist',
    read_time: '7 min read',
    image_url: '/images/hero-bridal-model.webp',
    image_alt: 'Indian bride wearing traditional 22K pure gold bridal jewellery set',
    meta_title: 'Indian Bridal Gold Trousseau Checklist | SaiSwarna Jewellers',
    meta_description: 'Plan your pure 22K gold wedding trousseau effortlessly with our expert guide to bridal chokers, rani haars, jhumkas, kadas, rings, and mangalsutra.',
    meta_keywords: 'indian bridal gold jewellery, bridal gold trousseau list, wedding gold necklace set, bridal kadas, gold mangalsutra bridal',
    published: 1,
    content: `
      <p>Building a bridal gold trousseau is one of the most joyful chapters of Indian wedding preparation. Rather than choosing every piece at random, selecting complementary proportions, finishes, and weights ensures your ornaments look breathtaking on the wedding day and remain effortlessly wearable for decades thereafter.</p>
      <h2>1. Layering Necklaces with Graceful Proportion</h2>
      <p>The secret to a regal bridal neckline is intentional spacing. Pair a snug, richly carved <strong>collar choker</strong> right above the collarbone with a mid-length <strong>kasu mala or lotus necklace</strong>, and anchor the silhouette with a sweeping <strong>long temple rani haar</strong>. Choose a unified gold tone—such as warm antique matte gold—so all three tiers read as one cohesive royal suite.</p>
      <h2>2. Statement Earrings That Balance Comfort</h2>
      <p>For ceremonies lasting several hours, ornate <strong>bell jhumkas</strong> or sculpted <strong>chandbalis</strong> in hollow-backed 22K gold deliver dramatic presence without straining the earlobes. Opt for secure screw-back posts or discreet ear chains (matal) that gracefully disperse weight into the hair.</p>
      <h2>3. Framing the Wrists with Bangles and Kadas</h2>
      <p>Sandwich slender engraved filigree bangles between a pair of broad <strong>Padma Nakshi screw-clasp kadas</strong>. This creates timeless texture on both wrists while keeping individual bangles versatile enough to wear separately to family dinners or festive pujas.</p>
      <h2>4. The Sacred Mangalsutra and Finishing Touches</h2>
      <p>Select a traditional dual-strand <strong>vati or lotus mangalsutra</strong> paired with a lightweight detachable option for future everyday wear. Complete the bridal portrait with a sculpted solid gold ring and coordinated maang tikka—creating an heirloom collection woven exclusively in pure 22K gold.</p>
    `
  },
  {
    title: 'Temple, Nakshi and Kasu Craftsmanship: Celebrating India’s Gold Heritage',
    slug: 'temple-nakshi-kasu-indian-gold-craftsmanship',
    category: 'Heritage & Craft',
    excerpt: 'Journey inside traditional Indian goldsmithing workshops to learn how hand-chasing, repoussé carving, and coin shingling transform raw 22K gold into wearable art.',
    author: 'Ananya Deshmukh, Chief Gem & Gold Historian',
    read_time: '6 min read',
    image_url: '/images/craft-soldering.webp',
    image_alt: 'Master goldsmith torch-soldering intricate 22K gold ornament',
    meta_title: 'Temple, Nakshi & Kasu Gold Craftsmanship | SaiSwarna Jewellers',
    meta_description: 'Discover the artistry behind traditional Indian temple gold jewellery, deep nakshi carving, and antique kasu mala coin necklaces at SaiSwarna Jewellers.',
    meta_keywords: 'temple gold jewellery, nakshi gold craftsmanship, kasu mala necklace, antique indian gold, handcrafted 22k gold',
    published: 1,
    content: `
      <p>True heirloom gold jewellery is never stamped in haste. Across Southern and Western India, centuries-old goldsmith lineages continue to shape molten 22K gold by hand, turning mythological motifs, blooming lotuses, and sacred geometry into luminous three-dimensional sculpture.</p>
      <h2>Temple Gold &amp; Deep Nakshi Repoussé</h2>
      <p>The word <em>nakshi</em> originates from the art of hand-engraving. Master artisans first melt pure gold sheet and soften it onto a warm resin-lac bed (called <em>araku</em>). Working from the reverse with dozens of tiny steel punches, they patiently push sacred forms—Lakshmi medallions, peacocks, swans, and lotus petals—outward into sculptural relief. Next, finer front-side chasing sharpens every feather, petal vein, and beaded border before a gentle antique oxidation reveals extraordinary depth.</p>
      <h2>The Timeless Rhythm of Kasu Mala</h2>
      <p>A hallmark of classical South Indian wedding attire, the <strong>Kasu Mala</strong> consists of overlapping pure gold coins meticulously soldered along an articulated spine. Its enduring appeal lies in pure gold simplicity: no stones distract from the rhythmic gleam of dozens of golden medallions resting gracefully against deep maroon or Kanjeevaram silk.</p>
      <h2>Why Handcrafted Pure Gold Ages Beautifully</h2>
      <p>Unlike trend-driven plated fashion accessories, handcrafted solid 22K gold acquires a richer, warmer patina with every passing decade. Each piece preserves intrinsic gold weight alongside irreplaceable human artistry—ready to be passed proudly from mother to daughter.</p>
    `
  },
  {
    title: 'How to Care for and Store Your 22K Gold Jewellery to Preserve Its Royal Lustre',
    slug: 'how-to-care-and-store-22k-gold-jewellery',
    category: 'Jewellery Care',
    excerpt: 'Simple at-home cleaning rituals, safe velvet storage habits, and essential wear precautions to keep your gold necklaces, bangles, earrings, and chains radiant forever.',
    author: 'Rajeshwari Kulkarni, Quality Assurance Head',
    read_time: '5 min read',
    image_url: '/images/gal-bangles-stack.webp',
    image_alt: 'Stacked 22K pure gold bangles and carved kadas arranged on ivory silk',
    meta_title: 'How to Care for & Store 22K Gold Jewellery | SaiSwarna Jewellers',
    meta_description: 'Protect the lustre of your 22K gold necklaces, bangles, jhumkas, and chains with our expert home cleaning and velvet storage tips.',
    meta_keywords: 'gold jewellery care, clean 22k gold at home, store gold bangles, preserve antique gold finish, gold maintenance tips',
    published: 1,
    content: `
      <p>Pure 22K gold never rusts or corrodes, yet perfumes, hairsprays, lotions, perspiration, and hurried storage can gradually veil its natural brilliance. With a few thoughtful rituals, your SaiSwarna ornaments will look as luminous on your golden anniversary as the day they left our showroom.</p>
      <h2>The Last-On, First-Off Golden Rule</h2>
      <p>Always put your gold jewellery on <strong>after</strong> applying skincare, makeup, perfume, and hair mist. Similarly, remove rings, chains, and bangles before showering, swimming in chlorinated pools, exercising, or handling household cleaners—chlorine and harsh detergents can gradually weaken gold solder joints over time.</p>
      <h2>Gentle At-Home Cleaning for High-Polish Gold</h2>
      <p>Soak everyday chains, rings, and plain bangles in a bowl of lukewarm water blended with two drops of mild, fragrance-free liquid soap for 15 minutes. Gently brush crevices using an ultra-soft baby toothbrush, rinse under clean running water (with the sink drain closed!), and pat completely dry on a lint-free cotton cloth. <em>Note:</em> Avoid abrasive toothpaste or harsh chemical dips on antique or temple-finish gold, as they can lift the deliberate dark patina that gives carvings their depth.</p>
      <h2>Separate Velvet Storage Prevents Micro-Scratches</h2>
      <p>Because 22K gold is relatively soft, heavy necklaces and broad kadas can scuff one another if tossed together. Store each heirloom individually in acid-free tissue paper, soft muslin pouches, or dedicated maroon velvet compartments inside a dry jewellery box. Bring your cherished bridal sets to SaiSwarna Jewellers annually for complimentary inspection of clasps, hinges, and ultrasonic care.</p>
    `
  },
  {
    title: 'Choosing the Ideal Gold Chain & Bangle Size: A Practical Sizing Guide',
    slug: 'gold-chain-length-and-bangle-size-guide',
    category: 'Gold Guide',
    excerpt: 'Measure your wrist and collarbone accurately at home before enquiring about 22K gold chains, mangalsutras, necklaces, and solid screw-clasp bridal kadas.',
    author: 'Meera Iyer, Bridal Stylist',
    read_time: '4 min read',
    image_url: '/images/prod-mugappu-chain.webp',
    image_alt: 'Selection of 22K yellow gold chains in warm golden lighting',
    meta_title: 'Gold Chain Length & Bangle Size Guide | SaiSwarna Jewellers',
    meta_description: 'Find your exact Indian gold bangle size (2.2 to 2.10) and ideal gold chain length for necklaces, everyday chains, and mangalsutras.',
    meta_keywords: 'gold bangle size chart india, gold chain length guide, how to measure bangle size, mangalsutra chain length, 22k gold chains',
    published: 1,
    content: `
      <p>Even the most exquisitely sculpted gold ornament feels truly royal only when its fit is effortless. Whether you are ordering a gift from afar or preparing for a private showroom fitting, here is how to pinpoint your ideal chain length and Indian bangle diameter.</p>
      <h2>Understanding Standard Gold Chain Lengths</h2>
      <ul>
        <li><strong>16 Inches (Collar / Choker):</strong> Sits snugly at the base of the throat; ideal for delicate bridal chokers and high-neck silk blouses.</li>
        <li><strong>18 Inches (Princess Length):</strong> The most versatile everyday length, resting gracefully on the collarbone—perfect for solo rope chains and short mangalsutras.</li>
        <li><strong>20–22 Inches (Matinee):</strong> Drops slightly below the collarbone, pairing effortlessly with carved lotus pendants or medium box chains.</li>
        <li><strong>24–30 Inches (Rani Haar / Long Chain):</strong> Sweeps elegantly across sarees and festive kurtas for classic royal layering.</li>
      </ul>
      <h2>Finding Your Indian Gold Bangle Size</h2>
      <p>For closed slip-on bangles, tuck your thumb toward your little finger (as if slipping on a bangle) and wrap a flexible measuring tape around the widest part of your knuckles. Match that circumference to standard Indian inner diameters: <strong>2.2</strong> (~5.4 cm), <strong>2.4</strong> (~5.7 cm), <strong>2.6</strong> (~6.0 cm), <strong>2.8</strong> (~6.4 cm), and <strong>2.10</strong> (~6.7 cm).</p>
      <p>If you prefer broad bridal kadas with substantial nakshi carving, hinged <strong>screw-clasp kadas</strong> offer both snug wrist styling and effortless comfort. Reach out via any SaiSwarna product enquiry form and our gold specialists will gladly help confirm your custom size.</p>
    `
  }
];

const SEED_ENQUIRIES = [
  {
    name: 'Kavita Deshpande',
    email: 'kavita.d@example.com',
    phone: '+91 98201 44512',
    subject: 'Bridal Consultation for December Wedding',
    product_name: 'Maharani Royal Bridal Gold Set',
    message: 'We would love to schedule a private family appointment this weekend to view the Maharani Royal Bridal Gold Set and matching nakshi kadas.',
    status: 'new'
  },
  {
    name: 'Vikramaditya Rao',
    email: 'vikram.rao@example.com',
    phone: '+91 98450 77231',
    subject: 'Custom Chain Length Enquiry',
    product_name: 'Suvarna Mugappu Rope Chain',
    message: 'Is the Suvarna Mugappu Rope Chain available in a 22-inch length with approximately 32 grams net gold weight?',
    status: 'in_progress'
  },
  {
    name: 'Meenakshi Nair',
    email: 'meenakshi.n@example.com',
    phone: '+91 99100 33198',
    subject: 'BIS HUID & Mangalsutra Enquiry',
    product_name: 'Shubh Mangal Vati Mangalsutra',
    message: 'Please share today’s 22K gold price estimate and net gold weight (excluding black beads) for the Shubh Mangal Vati Mangalsutra.',
    status: 'resolved'
  }
];

function seedDatabase() {
  // 1. Ensure default admin exists when ADMIN_EMAIL & ADMIN_PASSWORD are provided via env
  //    (never overwrites an existing admin account or password)
  if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
    const existingAdmin = db.get(`SELECT id FROM users WHERE LOWER(email) = ?`, [env.ADMIN_EMAIL]);
    if (!existingAdmin) {
      db.run(
        `INSERT INTO users (name, email, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, 'admin', 1)`,
        [env.ADMIN_NAME, env.ADMIN_EMAIL, '+91 98200 10000', hashPassword(env.ADMIN_PASSWORD)]
      );
      console.log(`✦ Seeded admin account for ${env.ADMIN_EMAIL}`);
    }
  } else {
    const anyAdmin = db.get(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`);
    if (!anyAdmin) {
      console.warn('[Security] No admin account exists and ADMIN_EMAIL / ADMIN_PASSWORD are not set in environment variables.');
    }
  }

  // 2. Optional demo customer account (only seeded outside production when DEMO_USER_PASSWORD is set)
  if (!env.IS_PROD && process.env.DEMO_USER_PASSWORD) {
    const demoEmail = 'priya.sharma@example.com';
    const existingDemo = db.get(`SELECT id FROM users WHERE LOWER(email) = ?`, [demoEmail]);
    if (!existingDemo) {
      db.run(
        `INSERT INTO users (name, email, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, 'user', 1)`,
        ['Priya Sharma', demoEmail, '+91 98111 22334', hashPassword(process.env.DEMO_USER_PASSWORD)]
      );
    }
  }

  // 3. Seed products only if table is empty
  const productCount = db.get(`SELECT COUNT(*) AS count FROM products`).count;
  if (productCount === 0) {
    db.transaction(() => {
      for (const p of SEED_PRODUCTS) {
        db.run(
          `INSERT INTO products (
            name, slug, category, purity, weight_grams, price_estimate, making_style, sku,
            short_description, description, image_url, image_alt, gallery_images, badge, featured, in_stock,
            meta_title, meta_description
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            p.name, p.slug, p.category, p.purity, p.weight_grams, p.price_estimate,
            p.making_style, p.sku, p.short_description, p.description, p.image_url,
            p.image_alt, JSON.stringify(p.gallery_images || [p.image_url]),
            p.badge, p.featured, p.in_stock, p.meta_title, p.meta_description
          ],
          { persist: false }
        );
      }
    });
  }

  // 3b. Upgrade legacy seeded .jpg paths to optimized WebP & multi-angle gallery_images
  db.transaction(() => {
    for (const p of SEED_PRODUCTS) {
      db.run(
        `UPDATE products
         SET image_url = ?, image_alt = ?, gallery_images = ?
         WHERE slug = ? AND (image_url LIKE '%.jpg' OR gallery_images IS NULL OR gallery_images = '' OR gallery_images = '[]')`,
        [p.image_url, p.image_alt, JSON.stringify(p.gallery_images || [p.image_url]), p.slug],
        { persist: false }
      );
    }
    for (const b of SEED_BLOGS) {
      db.run(
        `UPDATE blogs SET image_url = ?, image_alt = ? WHERE slug = ? AND image_url LIKE '%.jpg'`,
        [b.image_url, b.image_alt, b.slug],
        { persist: false }
      );
    }
  });

  // 4. Seed blogs only if table is empty
  const blogCount = db.get(`SELECT COUNT(*) AS count FROM blogs`).count;
  if (blogCount === 0) {
    db.transaction(() => {
      for (const b of SEED_BLOGS) {
        db.run(
          `INSERT INTO blogs (
            title, slug, category, excerpt, content, author, read_time, image_url, image_alt,
            meta_title, meta_description, meta_keywords, published
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            b.title, b.slug, b.category, b.excerpt, b.content.trim(), b.author,
            b.read_time, b.image_url, b.image_alt, b.meta_title, b.meta_description,
            b.meta_keywords, b.published
          ],
          { persist: false }
        );
      }
    });
  }

  // 5. Seed enquiries only if table is empty
  const enquiryCount = db.get(`SELECT COUNT(*) AS count FROM enquiries`).count;
  if (enquiryCount === 0) {
    db.transaction(() => {
      for (const e of SEED_ENQUIRIES) {
        const prod = db.get(`SELECT id FROM products WHERE name = ?`, [e.product_name]);
        db.run(
          `INSERT INTO enquiries (name, email, phone, subject, product_id, product_name, message, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [e.name, e.email, e.phone, e.subject, prod ? prod.id : null, e.product_name, e.message, e.status],
          { persist: false }
        );
      }
    });
  }

  // 5b. Seed realistic sample gold customer orders only if table is empty
  const orderCount = db.get(`SELECT COUNT(*) AS count FROM orders`).count;
  if (orderCount === 0) {
    const sampleOrders = [
      {
        order_number: 'SS-261220-A104',
        customer_name: 'Kavita Deshpande',
        customer_email: 'kavita.d@example.com',
        customer_phone: '+91 98201 44512',
        product_name: 'Maharani Royal Bridal Gold Set',
        quantity: 1,
        purity: '22K (916)',
        weight_grams: 148.5,
        total_estimate: 1278000,
        status: 'confirmed',
        shipping_address: 'Bandra West, Mumbai, Maharashtra',
        notes: 'Private showroom pickup scheduled ahead of muhurtham.'
      },
      {
        order_number: 'SS-261224-B209',
        customer_name: 'Priya Sharma',
        customer_email: 'priya.sharma@example.com',
        customer_phone: '+91 98111 22334',
        product_name: 'Padma Nakshi Bridal Kada Pair',
        quantity: 1,
        purity: '22K (916)',
        weight_grams: 64.0,
        total_estimate: 548000,
        status: 'crafting',
        shipping_address: 'Indiranagar, Bengaluru, Karnataka',
        notes: 'Custom screw-clasp bangle size 2.6 requested.'
      },
      {
        order_number: 'SS-261228-C317',
        customer_name: 'Vikramaditya Rao',
        customer_email: 'vikram.rao@example.com',
        customer_phone: '+91 98450 77231',
        product_name: 'Suvarna Mugappu Rope Chain',
        quantity: 1,
        purity: '22K (916)',
        weight_grams: 28.5,
        total_estimate: 238000,
        status: 'pending',
        shipping_address: 'Jubilee Hills, Hyderabad, Telangana',
        notes: 'Confirming 22-inch chain availability and HUID certificate.'
      }
    ];

    db.transaction(() => {
      for (const o of sampleOrders) {
        const prod = db.get(`SELECT id FROM products WHERE name = ?`, [o.product_name]);
        const usr = db.get(`SELECT id FROM users WHERE LOWER(email) = ?`, [o.customer_email]);
        db.run(
          `INSERT INTO orders (
            order_number, user_id, customer_name, customer_email, customer_phone,
            product_id, product_name, quantity, purity, weight_grams, total_estimate,
            status, shipping_address, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            o.order_number, usr ? usr.id : null, o.customer_name, o.customer_email, o.customer_phone,
            prod ? prod.id : null, o.product_name, o.quantity, o.purity, o.weight_grams,
            o.total_estimate, o.status, o.shipping_address, o.notes
          ],
          { persist: false }
        );
      }
    });
  }

  // 6. Seed default settings (indicative gold rates & showroom info)
  const defaultSettings = {
    rate_24k: String(env.DEFAULT_GOLD_RATES.rate_24k),
    rate_22k: String(env.DEFAULT_GOLD_RATES.rate_22k),
    rate_18k: String(env.DEFAULT_GOLD_RATES.rate_18k),
    rate_updated_at: new Date().toISOString(),
    showroom_phone: '+91 22 4890 9160',
    showroom_whatsapp: '+91 98200 91600',
    showroom_email: 'concierge@saiswarnajewellers.com',
    showroom_address: '108 Heritage Arcade, Zaveri Heritage Marg, Mumbai, Maharashtra 400002',
    showroom_hours: 'Mon – Sun: 10:30 AM – 8:30 PM IST'
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    const exists = db.get(`SELECT key FROM settings WHERE key = ?`, [key]);
    if (!exists) {
      db.run(`INSERT INTO settings (key, value) VALUES (?, ?)`, [key, value]);
    }
  }
}

module.exports = { seedDatabase };
