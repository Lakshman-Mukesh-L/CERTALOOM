export const DEFAULT_CERTIFICATE_CATEGORIES = [
  { slug: 'artificial-intelligence', name: 'Artificial Intelligence', description: 'AI fundamentals, generative AI, LLMs, and applied AI systems.' },
  { slug: 'machine-learning', name: 'Machine Learning', description: 'Supervised, unsupervised, deep learning, and MLOps.' },
  { slug: 'data-science', name: 'Data Science', description: 'Statistics, analytics, visualization, and data engineering.' },
  { slug: 'cloud-computing', name: 'Cloud Computing', description: 'AWS, Azure, GCP, Kubernetes, and cloud architecture.' },
  { slug: 'cybersecurity', name: 'Cybersecurity', description: 'Security operations, ethical hacking, governance, and compliance.' },
  { slug: 'software-development', name: 'Software Development', description: 'Programming languages, web, mobile, and system design.' },
  { slug: 'database-management', name: 'Database Management', description: 'SQL, NoSQL, data modeling, and database administration.' },
  { slug: 'networking', name: 'Networking', description: 'Network engineering, routing, switching, and protocols.' },
  { slug: 'design', name: 'Design', description: 'UI/UX, product design, graphic design, and accessibility.' },
  { slug: 'business', name: 'Business', description: 'Project management, agile, leadership, and strategy.' },
  { slug: 'other', name: 'Other', description: 'General certifications and cross-disciplinary credentials.' },
] as const;

export const CREDENTIAL_TYPES = [
  'certification',
  'course_completion',
  'badge',
  'license',
  'diploma',
  'bootcamp',
  'workshop',
  'other',
] as const;

export const CREDENTIAL_TYPE_LABELS: Record<(typeof CREDENTIAL_TYPES)[number], string> = {
  certification: 'Certification',
  course_completion: 'Course Completion',
  badge: 'Digital Badge',
  license: 'Professional License',
  diploma: 'Diploma',
  bootcamp: 'Bootcamp',
  workshop: 'Workshop',
  other: 'Other',
};

export const VISIBILITY_OPTIONS = ['private', 'public'] as const;

export const VERIFICATION_STATUSES = ['unverified', 'pending', 'verified', 'rejected'] as const;

export const METADATA_SOURCES = ['manual', 'ai'] as const;

export const STORAGE_BUCKET = 'certificates';

export const ALLOWED_FILE_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg'] as const;

export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
] as const;

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const SIGNED_URL_EXPIRY_SECONDS = 300; // 5 minutes

export const FILE_SIGNATURES: Record<string, number[][]> = {
  'application/pdf': [[0x25, 0x50, 0x44, 0x46]], // %PDF
  'image/png': [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]], // PNG header
  'image/jpeg': [
    [0xff, 0xd8, 0xff, 0xe0],
    [0xff, 0xd8, 0xff, 0xe1],
    [0xff, 0xd8, 0xff, 0xe2],
    [0xff, 0xd8, 0xff, 0xe3],
    [0xff, 0xd8, 0xff, 0xdb],
    [0xff, 0xd8, 0xff, 0xee],
  ],
};

export const THEME_OPTIONS = ['light', 'dark', 'system'] as const;
