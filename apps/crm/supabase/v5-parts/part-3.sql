-- CRM v5 part 3 of 7
alter table public.settings add column if not exists review_url text not null default '';
alter table public.settings add column if not exists tax_rate numeric(6,3) not null default 0;
alter table public.settings add column if not exists invoice_due_days int not null default 0;
alter table public.settings add column if not exists estimate_followup_days int not null default 2;
alter table public.settings add column if not exists invoice_reminder_days int not null default 3;
alter table public.settings add column if not exists review_delay_days int not null default 0;
alter table public.settings add column if not exists plan_notice_days int not null default 30;
alter table public.settings add column if not exists msg_lead_reply text not null default 'Hi {customer}, this is {company}. Thanks for reaching out about {service}. When is a good time for us to come out? You can also book online: {link}';
alter table public.settings add column if not exists msg_reminder text not null default 'Hi {customer}, a reminder from {company}: your appointment is tomorrow, {date}, between {window}. Reply to this text if you need to change it.';
alter table public.settings add column if not exists msg_estimate_followup text not null default 'Hi {customer}, this is {company} checking in on estimate #{number}. Any questions about the options? You can view and approve it here: {link}';
alter table public.settings add column if not exists msg_invoice_reminder text not null default 'Hi {customer}, a friendly reminder from {company}: invoice #{number} for {total} is still open. You can view and pay it here: {link}';
alter table public.settings add column if not exists msg_review text not null default 'Hi {customer}, thank you for choosing {company}. If {tech} took good care of you, a quick Google review helps our small team a lot: {link}';
alter table public.settings add column if not exists msg_plan_due text not null default 'Hi {customer}, it''s time for your {plan} visit with {company}. Reply with a day that works, or book online: {link}';
update public.settings set msg_invoice = 'Hi {customer}, thank you for choosing {company}. Your invoice #{number} for {total} is ready. View and pay securely: {link}'
where id = 1 and msg_invoice like 'Hi {customer}, thank you for choosing {company}. Your invoice total is {total}.%';
update public.settings set review_url = 'https://g.page/r/CclD2bGyjAf7EBE/review' where id = 1 and review_url = '';
