"""Generate reviewed teaching editions and original synthetic companions.
No original notebook is executed. Raw coursework data is never read by this tool.
"""
from pathlib import Path
import csv,io,json,sqlite3,zipfile,html
ROOT=Path(__file__).resolve().parents[1];OUT=ROOT/'web/resources';OUT.mkdir(parents=True,exist_ok=True)
RIGHTS='''Copyright © 2025–2026 Hephzibah Behulah.
Reviewed study editions retain attribution to the existing owner-authored Sales Exploration and Bicycle SQL projects. Non-commercial study with attribution is permitted; commercial or institutional reuse requires the author's permission. This follows the owner's existing notebook notice rather than granting rights over third-party coursework data.
All companion rows are newly authored synthetic examples, not the original workbook or customer/staff tables. The original source datasets, Power BI custom visuals and classroom artwork are not included. Contact the author through https://hephzibahbehulah.com/contact.
'''
(OUT/'study-rights.txt').write_text(RIGHTS)
def write_csv(name,rows,headers=None):
 buffer=io.StringIO(newline='');w=csv.DictWriter(buffer,fieldnames=headers or list(rows[0]));w.writeheader();w.writerows(rows);text=buffer.getvalue();(OUT/name).write_text(text);return text
sales=[];customers=[]
for n in range(1,13):customers.append({'Customer ID':f'LEARN-{n:03}','Customer Name':f'Learner {n:03}','Segment':['Consumer','Corporate','Home Office'][(n-1)%3],'City':f'Practice City {(n-1)%4+1}','State':f'Practice State {(n-1)%4+1}','Country':'Exampleland'})
for i in range(48):
 customer=customers[i%12];quantity=1+i%5;price=[35,80,140,225][i%4];discount=[0,.05,.1][i%3];sale=round(quantity*price*(1-discount),2)
 sales.append({'Row ID':i+1,'Order ID':f'PRACTICE-{i+1:04}','Order Date':f'{2023+i//12}-{i%12+1:02}-15','Ship Date':f'{2023+i//12}-{i%12+1:02}-18','Ship Mode':['Standard','Express'][i%2],**customer,'Postal Code':f'EX-{i%4+1:02}','Market':'Practice','Region':['North','South','East','West'][i%4],'Product ID':f'ITEM-{i%9+1:03}','Category':['Technology','Furniture','Office Supplies'][i%3],'Sub-Category':['Devices','Chairs','Paper'][i%3],'Product Name':f'Practice item {i%9+1:03}','Sales':sale,'Quantity':quantity,'Discount':discount,'Profit':round(sale*(.08+.02*(i%4)),2),'Shipping Cost':round(4+quantity*.75,2),'Order Priority':['Normal','High'][i%2]})
write_csv('sales-practice.csv',sales)
def zip_bytes(entries):
 buffer=io.BytesIO()
 with zipfile.ZipFile(buffer,'w',compression=zipfile.ZIP_DEFLATED) as z:
  for name,body in entries:
   info=zipfile.ZipInfo(name,date_time=(2026,1,1,0,0,0));info.compress_type=zipfile.ZIP_DEFLATED;z.writestr(info,body)
 return buffer.getvalue()
def xlsx(rows_by_sheet):
 ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';entries=[];sheetxml=[];rels=[]
 for index,(name,rows) in enumerate(rows_by_sheet.items(),1):
  grid=[list(rows[0])]+[list(row.values()) for row in rows];xml=[]
  for rn,row in enumerate(grid,1):
   cells=[]
   for cn,value in enumerate(row):
    n=cn+1;column=''
    while n:n,r=divmod(n-1,26);column=chr(65+r)+column
    ref=f'{column}{rn}'
    cells.append(f'<c r="{ref}"><v>{value}</v></c>' if isinstance(value,(int,float)) else f'<c r="{ref}" t="inlineStr"><is><t>{html.escape(str(value))}</t></is></c>')
   xml.append(f'<row r="{rn}">'+''.join(cells)+'</row>')
  entries.append((f'xl/worksheets/sheet{index}.xml',f'<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="{ns}"><sheetData>'+''.join(xml)+'</sheetData></worksheet>'))
  sheetxml.append(f'<sheet name="{name}" sheetId="{index}" r:id="rId{index}"/>');rels.append(f'<Relationship Id="rId{index}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet{index}.xml"/>')
 entries.extend([('[Content_Types].xml','<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+''.join(f'<Override PartName="/xl/worksheets/sheet{i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' for i in range(1,len(rows_by_sheet)+1))+'</Types>'),('_rels/.rels','<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'),('xl/workbook.xml',f'<?xml version="1.0"?><workbook xmlns="{ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+''.join(sheetxml)+'</sheets></workbook>'),('xl/_rels/workbook.xml.rels','<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+''.join(rels)+'</Relationships>')]);return zip_bytes(entries)
(OUT/'sales-practice.xlsx').write_bytes(xlsx({'Orders':sales,'Customers':customers}))
script='''# Reviewed edition of the existing Maincode.py by Hephzibah Behulah.
# Original notebook terms: non-commercial study with attribution.
# Download sales-practice.xlsx alongside this file. No original customer data is included.
from pathlib import Path
import pandas as pd

def clean(frame):
    frame = frame.copy()
    frame.columns = frame.columns.str.strip().str.lower().str.replace(" ", "_", regex=False)
    return frame

book = Path(__file__).with_name("sales-practice.xlsx")
orders = clean(pd.read_excel(book, sheet_name="Orders"))
customers = clean(pd.read_excel(book, sheet_name="Customers"))
orders["order_date"] = pd.to_datetime(orders["order_date"])
orders["year"] = orders["order_date"].dt.year
sales_by_region_category_year = orders.groupby(["region", "category", "year"], as_index=False)["sales"].sum()
profit_by_category = orders.groupby("category", as_index=False)["profit"].sum().sort_values("profit", ascending=False)
# Validate the intended many-to-one relationship; duplicate customers must not inflate sales.
joined = orders.merge(customers[["customer_id", "segment"]], on="customer_id", how="left", validate="many_to_one", suffixes=("", "_customer"))
sales_by_year = orders.groupby("year", as_index=False)["sales"].sum()
assert len(joined) == len(orders)
print("Synthetic orders:", len(orders), "Total sales:", round(orders["sales"].sum(), 2))
print(sales_by_region_category_year.to_string(index=False))
print(profit_by_category.to_string(index=False))
print(sales_by_year.to_string(index=False))
'''
(OUT/'sales-analysis.py').write_text(script)
def md(text):return {'cell_type':'markdown','metadata':{},'source':text.splitlines(keepends=True)}
def code(text):return {'cell_type':'code','metadata':{},'execution_count':None,'outputs':[],'source':text.splitlines(keepends=True)}
def notebook(name,cells):
 for index,cell in enumerate(cells,1):cell['id']=f'study-{index:03d}'
 d={'cells':cells,'metadata':{'kernelspec':{'display_name':'Python 3','language':'python','name':'python3'},'language_info':{'name':'python'}},'nbformat':4,'nbformat_minor':5};(OUT/name).write_text(json.dumps(d,indent=2)+'\n');return d
sales_cells=[md('# Sales Exploration — reviewed study edition\nCopyright © 2025–2026 Hephzibah Behulah. Non-commercial study with attribution; commercial/institutional reuse requires permission. Adapted from the existing Maincodes.ipynb and five original tasks. Original outputs, contact details, private report links and unsupported draft code are removed. Companion observations are entirely synthetic.'),md('## Open your own study copy\nDownload the sales study pack and open this notebook beside sales-practice.xlsx. Local requirements: Python, pandas, openpyxl and matplotlib. No package is installed or code executed by the website.'),code('import pandas as pd\nimport matplotlib.pyplot as plt\n'),md('## Inspect schema and missing values\nRead the explicitly synthetic Orders sheet; inspect types before interpreting numbers.'),code('orders = pd.read_excel("sales-practice.xlsx", sheet_name="Orders")\norders.columns = orders.columns.str.strip().str.lower().str.replace(" ", "_", regex=False)\norders.dtypes\n'),code('orders.isna().sum()\n'),md('## Task 1 — clean the names\nThe original Python draft used a misspelled attribute. The reviewed expression above assigns normalized column names without replacing the table with an index.'),md('## Task 2 — aggregate sales by region, category and year'),code('orders["order_date"] = pd.to_datetime(orders["order_date"])\norders["year"] = orders["order_date"].dt.year\nsummary = orders.groupby(["region", "category", "year"], as_index=False)["sales"].sum()\nsummary\n'),md('## Task 3 — compare category profit'),code('orders.groupby("category", as_index=False)["profit"].sum().sort_values("profit", ascending=False)\n'),md('## Task 4 — join safely\nThe original workbook has Orders, Returns and People sheets, not the Customers sheet assumed by the draft. The practice workbook deliberately supplies a Customers sheet. Validate its unique key so a join cannot multiply orders.'),code('customers = pd.read_excel("sales-practice.xlsx", sheet_name="Customers")\ncustomers.columns = customers.columns.str.strip().str.lower().str.replace(" ", "_", regex=False)\nmerged = orders.merge(customers[["customer_id", "segment"]], on="customer_id", how="left", validate="many_to_one", suffixes=("", "_customer"))\nassert len(merged) == len(orders)\nmerged.head()\n'),md('## Task 5 — visualize revenue over time\nThese invented totals teach aggregation; they are not real business performance.'),code('annual = orders.groupby("year")["sales"].sum()\nax = annual.plot(kind="bar", title="Synthetic sales by year")\nax.set_ylabel("Practice currency units")\nplt.tight_layout()\nplt.show()\n')]
sales_nb=notebook('sales-study.ipynb',sales_cells)
# Newly authored fictitious relational data: no original record is transformed or copied.
tables={
 'brands':[{'brand_id':i,'brand_name':f'Practice Brand {i}'} for i in range(1,4)],
 'categories':[{'category_id':i,'category_name':n} for i,n in enumerate(['City','Trail','Touring'],1)],
 'customers':[{'customer_id':i,'first_name':'Learner','last_name':f'{i:03}','phone':f'+1202555{100+i:04}' if i%2 else None,'email':f'learner{i:03}@example.invalid','street':f'Training Street {i}','city':['North Practice','South Practice','East Practice'][i%3],'state':['NP','SP','EP'][i%3],'zip_code':f'P{i:04}'} for i in range(1,13)],
 'stores':[{'store_id':i,'store_name':f'Learning Store {i}','phone':None,'email':f'store{i}@example.invalid','street':f'Example Avenue {i}','city':['North Practice','South Practice','East Practice'][i-1],'state':['NP','SP','EP'][i-1],'zip_code':f'S{i:04}'} for i in range(1,4)]}
tables['staffs']=[{'staff_id':i,'first_name':'Tutor','last_name':f'{i:03}','email':f'tutor{i:03}@example.invalid','phone':None,'active':1,'store_id':(i-1)%3+1,'manager_id':None} for i in range(1,7)]
tables['products']=[{'product_id':i,'product_name':f'Practice {"Frameset" if i%3==0 else "Bicycle"} {i}','brand_id':(i-1)%3+1,'category_id':(i-1)%3+1,'model_year':2025,'list_price':200+i*35} for i in range(1,10)]
tables['orders']=[{'order_id':i,'customer_id':(i-1)%12+1,'order_status':4,'order_date':f'2025-01-{(i-1)%12+1:02}','required_date':f'2025-01-{(i-1)%12+2:02}','shipped_date':f'2025-01-{(i-1)%12+2:02}','store_id':(i-1)%3+1,'staff_id':(i-1)%6+1} for i in range(1,25)]
tables['order_items']=[{'order_id':i,'item_id':1,'product_id':(i-1)%9+1,'quantity':1+i%3,'list_price':200+((i-1)%9+1)*35,'discount':[0,.05,.1][i%3]} for i in range(1,25)]
tables['stocks']=[{'store_id':store,'product_id':product,'quantity':5+(store*product)%12} for store in range(1,4) for product in range(1,10)]
schema='''PRAGMA foreign_keys=ON;
CREATE TABLE brands(brand_id INTEGER PRIMARY KEY,brand_name TEXT NOT NULL);
CREATE TABLE categories(category_id INTEGER PRIMARY KEY,category_name TEXT NOT NULL);
CREATE TABLE customers(customer_id INTEGER PRIMARY KEY,first_name TEXT,last_name TEXT,phone TEXT,email TEXT,street TEXT,city TEXT,state TEXT,zip_code TEXT);
CREATE TABLE stores(store_id INTEGER PRIMARY KEY,store_name TEXT,phone TEXT,email TEXT,street TEXT,city TEXT,state TEXT,zip_code TEXT);
CREATE TABLE staffs(staff_id INTEGER PRIMARY KEY,first_name TEXT,last_name TEXT,email TEXT,phone TEXT,active INTEGER,store_id INTEGER REFERENCES stores(store_id),manager_id INTEGER REFERENCES staffs(staff_id));
CREATE TABLE products(product_id INTEGER PRIMARY KEY,product_name TEXT,brand_id INTEGER REFERENCES brands(brand_id),category_id INTEGER REFERENCES categories(category_id),model_year INTEGER,list_price REAL);
CREATE TABLE orders(order_id INTEGER PRIMARY KEY,customer_id INTEGER REFERENCES customers(customer_id),order_status INTEGER,order_date TEXT,required_date TEXT,shipped_date TEXT,store_id INTEGER REFERENCES stores(store_id),staff_id INTEGER REFERENCES staffs(staff_id));
CREATE TABLE order_items(order_id INTEGER REFERENCES orders(order_id),item_id INTEGER,product_id INTEGER REFERENCES products(product_id),quantity INTEGER,list_price REAL,discount REAL,PRIMARY KEY(order_id,item_id));
CREATE TABLE stocks(store_id INTEGER REFERENCES stores(store_id),product_id INTEGER REFERENCES products(product_id),quantity INTEGER,PRIMARY KEY(store_id,product_id));
'''
(OUT/'bicycle-schema.sql').write_text(schema)
path=OUT/'bicycle-practice.db';path.unlink(missing_ok=True);connection=sqlite3.connect(path);connection.executescript(schema)
for table in ['brands','categories','customers','stores','staffs','products','orders','order_items','stocks']:
 records=tables[table];keys=list(records[0]);connection.executemany(f'INSERT INTO {table} ({",".join(keys)}) VALUES ({",".join("?" for _ in keys)})',[[r[k] for k in keys] for r in records])
connection.commit();assert not connection.execute('PRAGMA foreign_key_check').fetchall()
queries=[('Inspect orders by date','SELECT order_id, order_date, store_id FROM orders ORDER BY order_date, order_id LIMIT 5;'),('Find products containing a word',"SELECT product_id, product_name, list_price FROM products WHERE product_name LIKE '%Frameset%' ORDER BY product_id;"),('Select by numeric identifier','SELECT customer_id, city, state FROM customers WHERE customer_id = 1;'),('Filter a set of regions',"SELECT customer_id, city, state FROM customers WHERE state IN ('NP', 'SP') ORDER BY customer_id LIMIT 5;"),('Distinguish a missing value','SELECT customer_id, state FROM customers WHERE phone IS NOT NULL ORDER BY customer_id;'),('Return all maximum-price ties','SELECT order_id, item_id, list_price FROM order_items WHERE list_price = (SELECT MAX(list_price) FROM order_items) ORDER BY order_id;'),('Count daily orders','SELECT order_date, COUNT(*) AS order_count FROM orders GROUP BY order_date ORDER BY order_date;'),('Join orders to customer regions','SELECT customers.state, COUNT(orders.order_id) AS order_count FROM orders JOIN customers ON orders.customer_id=customers.customer_id GROUP BY customers.state ORDER BY customers.state;'),('Join three tables','SELECT customers.state, stores.city, COUNT(*) AS order_count FROM orders JOIN customers ON orders.customer_id=customers.customer_id JOIN stores ON orders.store_id=stores.store_id GROUP BY customers.state, stores.city ORDER BY customers.state, stores.city;'),('Use a nested query','SELECT order_id, store_id FROM orders WHERE store_id=(SELECT store_id FROM stores WHERE store_id=1) ORDER BY order_id;'),('Name an intermediate result','WITH StoreOrders AS (SELECT * FROM orders WHERE store_id=1) SELECT order_id, order_date FROM StoreOrders ORDER BY order_id;'),('Inspect declared foreign keys','PRAGMA foreign_key_list(orders);')]
query_text='-- Reviewed exercises adapted from the existing Bicycle SQL notebook.\n-- © Hephzibah Behulah. Personal non-commercial study with attribution.\n-- Use ONLY the included synthetic bicycle-practice.db.\n\n'+'\n\n'.join('-- '+title+'\n'+query for title,query in queries)+'\n';(OUT/'bicycle-queries.sql').write_text(query_text)
query_results=[]
for title,query in queries:
 cursor=connection.execute(query);query_results.append({'title':title,'sql':query,'columns':[c[0] for c in cursor.description],'rows':[list(r) for r in cursor.fetchall()]})
connection.close()
bike_cells=[md('# Bicycle SQL Analysis — reviewed study edition\n© Hephzibah Behulah. Study with attribution; rights retained. This adapts the existing owner-authored Bicycle SQL notebook. Original outputs, attachments, personal-name lookup and raw customer/staff records are excluded. The companion database and CSVs are newly invented training data, not anonymized original rows.'),md('## Open the companion database\nDownload the bicycle study pack. This notebook uses only the Python standard library and the included synthetic database. No original notebook code is executed by the website.'),code('import sqlite3\nfrom pathlib import Path\nconnection = sqlite3.connect("file:bicycle-practice.db?mode=ro", uri=True)\nconnection.execute("PRAGMA foreign_keys=ON")\n\ndef show(sql, parameters=()):\n    cursor = connection.execute(sql, parameters)\n    print([column[0] for column in cursor.description])\n    for row in cursor.fetchall():\n        print(row)\n')]
for title,query in queries:bike_cells.extend([md('## '+title),code('show('+repr(query)+')\n')])
bike_cells.extend([md('## Safely parameterize an identifier\nThe original f-string example is replaced by a bound parameter. Do not interpolate input into SQL.'),code('def get_store_orders(store_id):\n    return connection.execute("SELECT order_id, order_date FROM orders WHERE store_id=? ORDER BY order_id", (int(store_id),)).fetchall()\n\nget_store_orders(1)\n'),md('## Check what the integrity query means\nThe old pandas-imported database did not necessarily declare foreign keys. This new practice database declares them explicitly. A nonempty PRAGMA result describes those constraints; it does not prove that an unrelated imported database is valid.'),code('connection.close()\n')]);bike_nb=notebook('bicycle-study.ipynb',bike_cells)
dax='''// Reviewed adaptation of the Revenue Growth % measure in the original Power BI template.
// © Hephzibah Behulah. Use the included synthetic Orders workbook, not private source connections.
// Study blueprint: create Calendar with Modeling > New table, then add EACH remaining definition separately with New measure.
// This is not a single executable DAX Query View script.
// Set Orders[Order Date] to Date type. Mark Calendar[Date] as the date table and relate it to Orders[Order Date].
Calendar = CALENDAR(MIN(Orders[Order Date]), MAX(Orders[Order Date]))
Total Sales = SUM(Orders[Sales])
Total Profit = SUM(Orders[Profit])
Total Units = SUM(Orders[Quantity])
Order Count = DISTINCTCOUNT(Orders[Order ID])
Revenue Growth % =
VAR PreviousRevenue = CALCULATE([Total Sales], DATEADD(Calendar[Date], -1, YEAR))
RETURN DIVIDE([Total Sales] - PreviousRevenue, PreviousRevenue)
// Blank is intentional when no previous-year denominator exists; do not report invented 0% growth.
''';(OUT/'dashboard-measures.dax').write_text(dax)
readme='''Reviewed study packs — Hephzibah Behulah
All included rows are newly authored synthetic examples. Original raw workbook, database, customer/staff tables, Power BI connections/custom visuals and notebook outputs are NOT included.
Sales: open sales-study.ipynb or run sales-analysis.py beside sales-practice.xlsx. Local Python requirements are pandas, openpyxl and matplotlib for the optional chart. The reviewed script fixes column normalization, date/year creation and the missing Customers-sheet assumption.
Bicycle: open bicycle-study.ipynb beside bicycle-practice.db. Python's standard-library sqlite3 is sufficient. The database is read-only in the notebook and has real declared foreign keys. The SQL file includes only reviewed SELECT/PRAGMA exercises.
Dashboard: follow dashboard-measures.dax with the synthetic workbook. Create the explicit calendar relationship before using previous-year calculations. The browser library also provides a local preview without requiring Power BI.
Rights: see study-rights.txt. Never upload real customer/staff files to a public hosting build. The optional local CSV tool processes selected numeric columns only in the current browser tab.
'''
(OUT/'study-pack-readme.txt').write_text(readme)
csv_entries=[]
for name,rows in tables.items():
 buffer=io.StringIO(newline='');writer=csv.DictWriter(buffer,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows);csv_entries.append((name+'.csv',buffer.getvalue()))
(OUT/'bicycle-csv.zip').write_bytes(zip_bytes(csv_entries+[('STUDY-README.txt',readme),('study-rights.txt',RIGHTS)]))
sales_names=['sales-study.ipynb','sales-analysis.py','sales-practice.csv','sales-practice.xlsx','dashboard-measures.dax','study-pack-readme.txt','study-rights.txt'];bike_names=['bicycle-study.ipynb','bicycle-practice.db','bicycle-schema.sql','bicycle-queries.sql','study-pack-readme.txt','study-rights.txt']
for name,names,extra in [('sales-study-pack.zip',sales_names,[]),('bicycle-study-pack.zip',bike_names,csv_entries)]:
 (OUT/name).write_bytes(zip_bytes([(n,(OUT/n).read_bytes()) for n in names]+extra))
resources=[
 {'id':'sales-notebook','type':'Project','topic':'Python · sales analysis','title':'Sales Exploration notebook','summary':'Work through the five existing project tasks with a reviewed notebook, a corrected join and clearly synthetic companion sheets.','origin':'Reviewed adaptation of the existing Maincodes.ipynb and project task list. Original stored outputs and contact details are removed.','sections':[{'title':'The five original tasks','text':'Clean column names; aggregate sales by region, category and year; compare profitable categories; validate an orders/customer join; visualize the trend.'},{'title':'A corrected study edition','text':'The raw workbook has Orders, Returns and People sheets. The draft assumed a Customers sheet that was not there. The included practice workbook supplies its own invented Customers sheet, and the reviewed join checks many-to-one cardinality.'}],'cells':sales_cells,'downloads':[{'label':'Download notebook','href':'resources/sales-study.ipynb'},{'label':'Complete sales study pack','href':'resources/sales-study-pack.zip'}]},
 {'id':'bicycle-notebook','type':'Project','topic':'SQL · relational data','title':'Bicycle SQL notebook','summary':'Explore filtering, joins, nested queries, CTEs and integrity using the reviewed existing SQL project.','origin':'Reviewed adaptation of the existing bicycle-sql.ipynb. Real-person lookup, raw outputs and attachments are excluded; examples use only invented companion records.','sections':[{'title':'Learn the original query sequence','text':'Start with ordering and filters, then join orders to regions, name intermediate results with a CTE and inspect actual foreign-key declarations.'},{'title':'Safer queries','text':'The arbitrary non-grouped MAX example is replaced with an explicit maximum-price selection that returns ties. The f-string function is replaced with bound SQL parameters.'}],'cells':bike_cells,'downloads':[{'label':'Download notebook','href':'resources/bicycle-study.ipynb'},{'label':'Complete bicycle study pack','href':'resources/bicycle-study-pack.zip'}]},
 {'id':'sales-code','type':'Code','topic':'Python · data cleaning','title':'Sales analysis starter script','summary':'A runnable reviewed edition of the existing Python starter: normalized columns, dates, aggregation and a validated join.','origin':'Adapted from the existing Maincode.py. The existing column-cleaning, date and aggregation tasks are reviewed into one reproducible script.','sections':[{'title':'Run locally','text':'Download the sales study pack, keep the script beside sales-practice.xlsx, and use Python with pandas and openpyxl. The website displays the source; it does not execute Python or install packages.'}],'code':script,'downloads':[{'label':'Download Python script','href':'resources/sales-analysis.py'},{'label':'Get workbook and script','href':'resources/sales-study-pack.zip'}]},
 {'id':'sales-data','type':'Dataset','topic':'CSV · Excel · aggregation','title':'Sales practice workbook','summary':'48 invented orders and 12 invented customer entities in matching CSV/XLSX formats, ready for the original sales tasks.','origin':'New original synthetic companion, not the raw GlobalSuperstore dataset or an anonymized copy of it.','sections':[{'title':'What you are downloading','text':'The workbook contains Orders and Customers sheets. Labels such as Learner 001 and Practice City are fictional. Use the dataset for methods practice, not business conclusions.'}],'preview':'sales','downloads':[{'label':'Download CSV','href':'resources/sales-practice.csv'},{'label':'Download Excel workbook','href':'resources/sales-practice.xlsx'}]},
 {'id':'bicycle-data','type':'Dataset','topic':'SQLite · CSV · schemas','title':'Bicycle relational practice data','summary':'Nine related tables with invented entities, safe example contacts and declared foreign keys. Inspect every table schema and a bounded preview.','origin':'New original synthetic companion matching the existing project table structure. No raw customer, staff or store record is copied.','sections':[{'title':'Local learning, not a production database','text':'All contacts use the reserved example.invalid domain or fictional 555-01xx phone numbers. Numeric identifiers are not automatically meaningful prediction features.'}],'preview':'bicycle','downloads':[{'label':'Download SQLite database','href':'resources/bicycle-practice.db'},{'label':'Download nine-table CSV bundle','href':'resources/bicycle-csv.zip'},{'label':'Download schema SQL','href':'resources/bicycle-schema.sql'}]},
 {'id':'sql-exercises','type':'Code','topic':'SQL · joins · query practice','title':'Original SQL exercises, reviewed','summary':'Twelve working query examples reconstructed from the existing notebook, with a matching read-only practice database.','origin':'Reviewed query exercises from the existing Bicycle SQL study project, packaged with matching original synthetic practice data.','sections':[{'title':'Inspect the result, then run locally','text':'The preview shows precomputed results of these exact reviewed queries on the included synthetic SQLite database. It is not an arbitrary SQL execution service. Download the database and SQL to run the exercises locally.'}],'code':query_text,'preview':'queries','downloads':[{'label':'Download SQL exercises','href':'resources/bicycle-queries.sql'},{'label':'Get database and notebook','href':'resources/bicycle-study-pack.zip'}]},
 {'id':'dashboard','type':'Guide','topic':'Power BI · DAX · dashboard','title':'Sales dashboard and DAX blueprint','summary':'Study the existing dashboard objectives and revenue-growth measure, then filter a working browser preview on the companion data.','origin':'Based on the existing project README, task list and reviewed Revenue Growth % measure. The raw PBIT and its unverified custom visuals/connections are excluded.','sections':[{'title':'Four useful KPIs','text':'Inspect total sales, total profit, units and distinct orders, then compare category and year summaries. These values come from the included invented observations.'},{'title':'Build the calendar relationship','text':'For a Power BI version, import the practice Orders sheet, create and mark the calendar date table and link it to the order date. A missing prior-year denominator should remain blank rather than becoming an invented 0% growth rate.'}],'code':dax,'preview':'dashboard','downloads':[{'label':'Download reviewed DAX measures','href':'resources/dashboard-measures.dax'},{'label':'Download study workbook','href':'resources/sales-practice.xlsx'}]}
]
payload='// Reviewed project material and original synthetic companions. No raw coursework records.\nexport const studyRights = '+json.dumps(RIGHTS)+';\nexport const studyResources = '+json.dumps(resources,ensure_ascii=False)+';\nexport const salesPractice = '+json.dumps(sales,ensure_ascii=False)+';\nexport const bicyclePractice = '+json.dumps(tables,ensure_ascii=False)+';\nexport const sqlExamples = '+json.dumps(query_results,ensure_ascii=False)+';\n'
(ROOT/'web/library-data.mjs').write_text(payload)
print(json.dumps({'reviewed_library_entries':len(resources),'resource_files':len(list(OUT.iterdir())),'synthetic_sales_rows':len(sales),'synthetic_bicycle_tables':len(tables),'sql_examples_verified':len(query_results),'raw_source_notebooks_executed':False}))
