-- When a proposal for the building was first accepted. From then on only an owner can delete the building.
alter table building add column finished_at text;

-- An accepted proposal never changes its state, so the proposals know it for every older building.
update building set finished_at = (select min(coalesce(p.answered_at, p.created_at)) from proposal p where p.building_id = building.id and p.state = 'accepted');

-- From now on the database sets it, whether the customer accepts by link or a member marks it.
create trigger building_finished after update of state on proposal when new.state = 'accepted'
begin update building set finished_at = coalesce(finished_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) where id = new.building_id; end;
create trigger building_finished_new after insert on proposal when new.state = 'accepted'
begin update building set finished_at = coalesce(finished_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) where id = new.building_id; end;
