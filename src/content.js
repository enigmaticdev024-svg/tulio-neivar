// ─────────────────────────────────────────────────────────────
//  ALL EDITABLE CONTENT LIVES HERE.
//  Wrap words in *asterisks* to render them dimmed (50% opacity) —
//  that two-tone contrast is the core typographic look of the site.
//  Use \n for a manual line break.
//  Items marked TODO are placeholders: replace them with your own.
// ─────────────────────────────────────────────────────────────

export const site = {
  name: 'Tulio Neivar',
  initials: 'TN',
  role: 'Creative Developer & 3D Designer', // TODO
  location: 'based in [Your City]', // TODO
  currentRole: '/// Creative Developer at [Studio]', // TODO
  since: 'Working worldwide since 20XX', // TODO
  experience: '+X years of experience (+XX projects)', // TODO
  description:
    'Tulio Neivar — creative developer crafting immersive, high-performance web experiences with WebGL, Three.js and motion design.', // TODO
};

export const scenes = {
  hero: {
    lines: ['*Architect of* immersive *worlds ―*', '*Crafted* interactive development *&* 3D Design'], // TODO
    hint: '[Scroll] *to unfold*',
  },
  about: {
    lines: ['Creative *Software* Engineer', '*& 3D* designer, *building the* web *in depth*'], // TODO
    skills: 'WebGL & Three.js, GSAP *Animations, Shaders,*\n*Interactive Systems, 3D Compositions* & Beyond.', // TODO
  },
  works: {
    title: 'Featured Work & Projects',
    cta: '(Open works)',
  },
  manifesto: {
    title: 'Manifesto',
    gate: '[ keep scrolling ]',
  },
  rings: {
    lines: ['*Every pixel* in motion,', '*every motion* with intent.'], // TODO
    services: ['Creative Development', 'WebGL / 3D', 'UI · UX Design', 'Motion Systems'], // TODO
  },
  footer: {
    thanks: 'Thanks for visiting',
    credit: 'Development & 3D design by Tulio Neivar',
  },
};

// Four statements revealed one per scroll step in the Manifesto scene.
export const manifesto = [
  { text: 'Craft is a form of respect — *for the user, the work, and the people behind it.*' }, // TODO
  { text: 'Motion should explain, *never decorate.*' }, // TODO
  { text: 'Performance is a design decision, *made on day one.*' }, // TODO
  { text: 'Curiosity first. *Every project starts as an experiment.*' }, // TODO
];

// Works overlay. `video` is optional (put files in /public/videos/).
// Without video, a generated gradient in `accent` is shown.
export const projects = [
  {
    title: 'Project One', // TODO
    subtitle: 'Immersive Website',
    role: 'Creative Developer',
    skills: '[ WebGL, Three.js, GSAP, GLSL ]',
    year: '2026',
    link: '#',
    video: '',
    accent: '#0f3460',
  },
  {
    title: 'Project Two', // TODO
    subtitle: 'Mobile App',
    role: 'Frontend Developer & UI/UX Designer',
    skills: '[ React Native, Three.js ]',
    year: '2025',
    link: '#',
    video: '',
    accent: '#8a1c12',
  },
  {
    title: 'Project Three', // TODO
    subtitle: 'Brand Experience',
    role: 'Frontend Developer',
    skills: '[ GSAP, JavaScript, CSS ]',
    year: '2025',
    link: '#',
    video: '',
    accent: '#1a4a3a',
  },
  {
    title: 'Project Four', // TODO
    subtitle: 'E-commerce',
    role: 'Frontend Dev & UI/UX',
    skills: '[ OGL, React, Tailwind CSS ]',
    year: '2024',
    link: '#',
    video: '',
    accent: '#3d2a5c',
  },
];

// Contact links shown in the footer scene. TODO: replace hrefs.
export const links = [
  { label: 'Email', href: 'mailto:hello@example.com' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/' },
  { label: 'GitHub', href: 'https://github.com/' },
  { label: 'Instagram', href: 'https://www.instagram.com/' },
  { label: 'X.com', href: 'https://x.com/' },
];
