-- CERTIFY Phase 01 — Seed default certificate categories

insert into public.certificate_categories (slug, name, description, sort_order)
values
  ('artificial-intelligence', 'Artificial Intelligence', 'AI fundamentals, generative AI, LLMs, and applied AI systems.', 1),
  ('machine-learning', 'Machine Learning', 'Supervised, unsupervised, deep learning, and MLOps.', 2),
  ('data-science', 'Data Science', 'Statistics, analytics, visualization, and data engineering.', 3),
  ('cloud-computing', 'Cloud Computing', 'AWS, Azure, GCP, Kubernetes, and cloud architecture.', 4),
  ('cybersecurity', 'Cybersecurity', 'Security operations, ethical hacking, governance, and compliance.', 5),
  ('software-development', 'Software Development', 'Programming languages, web, mobile, and system design.', 6),
  ('database-management', 'Database Management', 'SQL, NoSQL, data modeling, and database administration.', 7),
  ('networking', 'Networking', 'Network engineering, routing, switching, and protocols.', 8),
  ('design', 'Design', 'UI/UX, product design, graphic design, and accessibility.', 9),
  ('business', 'Business', 'Project management, agile, leadership, and strategy.', 10),
  ('other', 'Other', 'General certifications and cross-disciplinary credentials.', 11)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;
