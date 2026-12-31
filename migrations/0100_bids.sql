-- The firm: what an hour costs, what goes on a proposal, and starting times it has changed.
create table shop (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  timezone text not null default 'America/New_York',
  wage real, payroll real not null default 12, supplies real not null default 5, overhead real not null default 12, margin real not null default 15,
  setup integer not null default 15,
  address text not null default '', phone text not null default '', email text not null default '',
  terms text not null default '',
  times text not null default '{}',
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create unique index shop_one on shop (workspace_id);
create table building (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  name text not null, customer text not null default '', email text not null default '', address text not null default '', note text not null default '',
  -- bid: being worked out or sent. job: we clean it now. ended: we used to. lost: went to someone else.
  stage text not null default 'bid',
  days text not null default '[0,1,2,3,4]',
  setup integer not null default 15,
  hours_window real not null default 4,
  other_cents integer not null default 0, other_name text not null default '',
  wage real, margin real,
  own_cents integer,
  price_cents integer,
  teaches integer not null default 1,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index building_workspace on building (workspace_id, stage, created_at);
create table room (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  building_id text not null references building(id) on delete cascade,
  seq integer not null default 0,
  body text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index room_building on room (building_id, seq);
create table worked (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  building_id text not null references building(id) on delete cascade,
  week text not null, minutes integer not null, by_name text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (building_id, week)
);
create table timing (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  task text not null, amount real not null, crowd integer not null default 0, seconds real not null, note text not null default '', by_name text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
create index timing_workspace on timing (workspace_id, created_at);
create table proposal (
  id text primary key,
  workspace_id text not null references organization(id) on delete cascade,
  building_id text not null references building(id) on delete cascade,
  number integer not null,
  state text not null default 'open',
  -- what the customer sees, frozen
  shown text not null,
  -- what only the firm sees: hours, costs and what is left
  inside text not null,
  price_cents integer not null,
  made_by text not null,
  answer_name text, answer_note text, answered_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  unique (workspace_id, number)
);
create index proposal_building on proposal (building_id, number);
