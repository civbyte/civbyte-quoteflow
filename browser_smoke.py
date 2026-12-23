import pathlib
import os
import tempfile
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import threading
p=pathlib.Path(__file__).resolve().parent
artifacts=pathlib.Path(os.environ.get('ARTIFACT_DIR') or tempfile.mkdtemp(prefix='quoteflow-smoke-'))
artifacts.mkdir(parents=True,exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(p/'dist')))
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_address[1])+'/'
with sync_playwright() as w:
    browser=w.chromium.launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if 'CHROMIUM_PATH' in os.environ else {}))
    page=browser.new_page(viewport={'width':1440,'height':1000},device_scale_factor=1,accept_downloads=True)
    page.set_default_timeout(7000)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.goto(url,wait_until='networkidle')
    page.get_by_role('heading',name='Welcome back').wait_for()
    assert page.get_by_role('button',name='Sign in',exact=True).is_disabled()
    page.screenshot(path=str(artifacts/'login.png'),full_page=True)
    page.get_by_role('button',name='Explore interactive demo').click()
    page.get_by_role('heading',name='Overview',exact=True).wait_for()
    page.screenshot(path=str(artifacts/'dashboard.png'),full_page=True)
    page.get_by_role('button',name='Add a client').click()
    page.get_by_label('Client / company name').fill('Demo Test Customer')
    page.get_by_label('Email',exact=True).fill('tester@example.com')
    page.get_by_role('button',name='Save client').click()
    page.get_by_text('Client created.').wait_for()
    print('PASS client creation',flush=True)
    page.get_by_role('button',name='New quotation',exact=True).click()
    page.get_by_label('Title').fill('QA sample build')
    page.get_by_label('Client',exact=True).select_option(label='Demo Test Customer')
    page.get_by_label('Item 1 description').fill('Installation')
    page.get_by_label('Item 1 quantity').fill('2')
    page.get_by_label('Item 1 rate').fill('1250')
    page.get_by_label('Tax rate (%)').fill('18')
    page.get_by_label('Discount (INR)').fill('500')
    page.get_by_label('Quote status').select_option('Accepted')
    page.get_by_label('Paid amount (INR)').fill('1000')
    page.get_by_text('₹2,360.00',exact=True).wait_for()
    page.get_by_text('₹1,360.00',exact=True).wait_for()
    page.screenshot(path=str(artifacts/'quotation.png'),full_page=True)
    page.get_by_role('button',name='Save quotation').click()
    page.get_by_text('Quotation saved.').wait_for()
    print('PASS quotation creation',flush=True)
    page.get_by_role('button',name='Quotations',exact=True).click()
    page.get_by_label('Search quotations').fill('QA sample build')
    row=page.get_by_role('row').filter(has_text='QA sample build')
    assert row.count()==1
    assert row.get_by_text('Accepted',exact=True).count()==1
    assert row.get_by_text('Partial',exact=True).count()==1
    with page.expect_download() as dl:
        row.get_by_role('button',name='Download',exact=False).click()
    download=dl.value
    download.save_as(str(artifacts/'sample-quotation.pdf'))
    assert (artifacts/'sample-quotation.pdf').read_bytes().startswith(b'%PDF-')
    print('PASS downloaded PDF',flush=True)
    page.reload(wait_until='networkidle')
    page.get_by_role('button',name='Explore interactive demo').click()
    page.get_by_role('button',name='Quotations',exact=True).click()
    assert page.get_by_text('QA sample build',exact=True).count()==1
    page.get_by_role('button',name='Clients',exact=True).click()
    page.get_by_role('button',name='Delete Demo Test Customer').click()
    page.get_by_text('Delete or reassign this client’s quotations first.').wait_for()
    page.get_by_role('button',name='Settings',exact=True).click()
    page.get_by_label('Business name').fill('Demo QA Business')
    page.get_by_role('button',name='Save settings').click()
    page.get_by_text('Settings saved.').wait_for()
    assert page.get_by_text('Demo QA Business',exact=True).count()==1
    mobile=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
    mobile.goto(url,wait_until='networkidle')
    mobile.get_by_role('button',name='Explore interactive demo').click()
    mobile.get_by_role('heading',name='Overview',exact=True).wait_for()
    assert mobile.evaluate('document.documentElement.scrollWidth <= innerWidth') 
    mobile.screenshot(path=str(artifacts/'mobile.png'),full_page=True)
    assert not errors, errors
    browser.close()
    print('PASS: rendered login; demo CRUD; exact totals and tax; payment status; PDF download; persistence after reload; client deletion guard; settings; mobile no page overflow; no page errors.')
