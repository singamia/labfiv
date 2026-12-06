import asyncio
from comum import *
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True);await ctx.add_init_script("if(!localStorage.getItem('labfiv.seeded')){localStorage.setItem('labfiv.seeded','1');localStorage.setItem('labfiv.v2',"+__import__('json').dumps(FX.read_text(encoding='utf-8'))+")}");pg=await ctx.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('http://localhost:8765/index.html#serv');await pg.wait_for_timeout(400)
        await pg.click('tr.click');await pg.wait_for_timeout(200);await pg.click('.itb button[data-id=cult]');await pg.wait_for_timeout(200)
        await pg.screenshot(path=out('mob_cult.png'))
        await pg.click('.itb button[data-id=cob]');await pg.wait_for_timeout(200);await pg.screenshot(path=out('mob_cob.png'),full_page=True)
        for h in ['home','fat','te','diag','prot','dash','rel']:
            await pg.evaluate(f"location.hash='{h}'");await pg.wait_for_timeout(120)
        print('scrollW',await pg.evaluate('document.documentElement.scrollWidth'),'ERR',errs);await b.close()
asyncio.run(main())
