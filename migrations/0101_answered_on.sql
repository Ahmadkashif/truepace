-- The day of the customer's answer, by the firm's clock. It is kept, so a new time zone doesn't move it.
-- Older answers keep the day that the proposal has shown until now.
alter table proposal add column answered_on text;
update proposal set answered_on = date(answered_at) where answered_at is not null;
