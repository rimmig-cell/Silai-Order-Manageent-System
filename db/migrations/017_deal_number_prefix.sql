-- Deal numbers use the prefix DL instead of QT (approved change to existing data). Only the prefix
-- changes: QT-2026-1307 becomes DL-2026-1307. No rows are added or removed.

ALTER TABLE quotations ALTER COLUMN number SET DEFAULT (
  'DL-' || to_char(now() AT TIME ZONE 'Asia/Dubai', 'YYYY') || '-'
  || lpad(nextval('quotation_number_seq')::text, 4, '0')
);

UPDATE quotations SET number = 'DL-' || substr(number, 4) WHERE number LIKE 'QT-%';

-- History comments that quote a deal number.
UPDATE sales_order_events
   SET comment = regexp_replace(comment, 'QT-(\d{4}-\d+)', 'DL-\1', 'g')
 WHERE comment ~ 'QT-\d{4}-\d+';
