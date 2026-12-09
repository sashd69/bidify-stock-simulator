-- Stocks you can trade, with starting prices for the simulated feed.
-- Phase 3 overwrites these prices with live market data.

insert into public.symbols (symbol, name, industry) values
  ('AAPL',  'Apple Inc.',              'Technology'),
  ('MSFT',  'Microsoft Corporation',   'Technology'),
  ('GOOGL', 'Alphabet Inc.',           'Technology'),
  ('META',  'Meta Platforms Inc.',     'Technology'),
  ('NVDA',  'NVIDIA Corporation',      'Technology'),
  ('AMZN',  'Amazon.com Inc.',         'Consumer Cyclical'),
  ('NKE',   'Nike Inc.',               'Consumer Cyclical'),
  ('TSLA',  'Tesla Inc.',              'Automotive'),
  ('NFLX',  'Netflix Inc.',            'Entertainment'),
  ('DIS',   'The Walt Disney Company', 'Entertainment'),
  ('JPM',   'JPMorgan Chase & Co.',    'Financial Services'),
  ('V',     'Visa Inc.',               'Financial Services'),
  ('JNJ',   'Johnson & Johnson',       'Healthcare'),
  ('PFE',   'Pfizer Inc.',             'Healthcare'),
  ('XOM',   'Exxon Mobil Corporation', 'Energy'),
  ('KO',    'The Coca-Cola Company',   'Consumer Defensive'),
  ('WMT',   'Walmart Inc.',            'Consumer Defensive'),
  ('BA',    'The Boeing Company',      'Industrials')
on conflict (symbol) do nothing;

insert into public.quotes (symbol, price, prev_close, volume) values
  ('AAPL', 172.34, 170.00, 58432100), ('MSFT', 378.56, 375.34, 25678900),
  ('GOOGL', 141.28, 139.72, 16789500), ('META', 472.95, 477.33, 19874300),
  ('NVDA', 924.67, 912.22, 42567800), ('AMZN', 178.12, 179.35, 33456700),
  ('NKE', 94.80, 95.40, 8123400),      ('TSLA', 218.96, 213.29, 94562100),
  ('NFLX', 612.13, 603.19, 7856200),   ('DIS', 103.48, 103.22, 9876500),
  ('JPM', 195.23, 196.68, 12345600),   ('V', 276.40, 274.10, 6543200),
  ('JNJ', 155.62, 156.10, 7012300),    ('PFE', 28.41, 28.30, 31234500),
  ('XOM', 110.25, 111.02, 15432100),   ('KO', 62.18, 61.95, 11234500),
  ('WMT', 165.30, 164.10, 9345600),    ('BA', 180.44, 182.90, 6789000)
on conflict (symbol) do nothing;
