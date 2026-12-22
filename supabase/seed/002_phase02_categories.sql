-- CERTALOOM Phase 02 — Extend certification categories without modifying Phase 01 seed

insert into public.certificate_categories (slug, name, description, sort_order)
values
  ('artificial-intelligence', 'Artificial Intelligence', 'AI fundamentals, generative AI, LLMs, and applied AI systems.', 1),
  ('machine-learning', 'Machine Learning', 'Supervised, unsupervised, deep learning, and MLOps.', 2),
  ('data-science', 'Data Science', 'Statistics, analytics, visualization, and data engineering.', 3),
  ('cloud-computing', 'Cloud Computing', 'Cloud architecture, containers, and distributed infrastructure.', 4),
  ('cybersecurity', 'Cybersecurity', 'Security operations, ethical hacking, governance, and compliance.', 5),
  ('software-development', 'Software Development', 'Programming languages, architecture, and software engineering.', 6),
  ('database-management', 'Database Management', 'SQL, NoSQL, data modeling, and database administration.', 7),
  ('networking', 'Networking', 'Network engineering, routing, switching, and protocols.', 8),
  ('devops', 'DevOps', 'CI/CD, infrastructure as code, observability, and SRE.', 9),
  ('web-development', 'Web Development', 'Frontend, backend, APIs, and modern web platforms.', 10),
  ('mobile-development', 'Mobile Development', 'iOS, Android, and cross-platform mobile apps.', 11),
  ('ui-ux-design', 'UI/UX Design', 'Product design, user research, prototyping, and accessibility.', 12),
  ('business-and-management', 'Business and Management', 'Project management, agile, leadership, and strategy.', 13),
  ('digital-marketing', 'Digital Marketing', 'SEO, analytics, paid media, and content strategy.', 14),
  ('other', 'Other', 'General certifications and cross-disciplinary credentials.', 15)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;
