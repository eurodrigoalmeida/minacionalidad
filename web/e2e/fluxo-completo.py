import os, sys, time, json
from playwright.sync_api import sync_playwright, expect
BASE = "http://localhost:4173"
OUT = "/home/claude/e2e/shots"; os.makedirs(OUT, exist_ok=True)
TS = str(int(time.time()))
SUPA = "https://qfnmjoxzxuojgqgqslxo.supabase.co"; KEY = "sb_publishable_8j69E1jDuDQkB2g4TdBj4A_JzDOvoA_"
EMAIL = f"eurodrigoalmeida+minac{TS}@gmail.com"
results = []
def ok(name, cond=True):
    results.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name, flush=True)

def guia(pg, nome, completo=False):
    """Fecha (ou percorre) o guia do primeiro acesso."""
    try: pg.wait_for_selector("[aria-labelledby=guia-titulo]", timeout=4000)
    except Exception: ok(f"guia aparece no primeiro acesso ({nome})", False); return
    ok(f"guia aparece no primeiro acesso ({nome})")
    if not completo:
        pg.click("[aria-labelledby=guia-titulo] >> text=Pular guia"); pg.wait_for_selector("[aria-labelledby=guia-titulo]", state="detached"); return
    n = 0
    while pg.locator("[aria-labelledby=guia-titulo]").count():
        n += 1
        pg.screenshot(path=f"{OUT}/guia-{nome}-{n:02d}.png")
        btn = pg.locator("[aria-labelledby=guia-titulo] button.btn-red")
        btn.click(); pg.wait_for_timeout(250)
        if n > 15: break
    ok(f"guia percorrido até o fim ({nome}, {n} passos)", n >= 6)

with sync_playwright() as p:
    b = p.chromium.launch(proxy={"server": os.environ["HTTPS_PROXY"], "bypass": "localhost,127.0.0.1"})
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="pt-BR")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
    pg.goto(BASE); pg.wait_for_selector("text=Começar sem cadastro")
    pg.screenshot(path=f"{OUT}/01-login.png")
    pg.click("text=Continuar com Apple"); ok("botão Apple mostra aviso", pg.locator(".toast").is_visible())
    pg.click("text=Começar sem cadastro")
    pg.wait_for_selector("text=Falta pouco!")
    pg.fill("input[placeholder='Seu nome']", "maria da silva")
    ok("nome capitalizado", pg.input_value("input[placeholder='Seu nome']") == "Maria da Silva")
    first = pg.locator("#busca-pais ~ *").count()
    lista = pg.locator("button:has(.flag)").first.inner_text()
    ok("Brasil é o primeiro país", "Brasil" in lista)
    pg.fill("#busca-pais", "bras"); pg.click("button:has-text('Brasil')")
    pg.screenshot(path=f"{OUT}/02-dados.png")
    pg.click("text=Começar a treinar")
    pg.wait_for_selector("text=¡Hola, Maria!"); ok("saudação ¡Hola, Maria!")
    guia(pg, "computador", completo=True)
    pg.reload(); pg.wait_for_selector("text=¡Hola, Maria!"); pg.wait_for_timeout(900)
    ok("guia não volta depois de visto", pg.locator("[aria-labelledby=guia-titulo]").count() == 0)
    ok("nota vazia mostra traço", pg.locator("[data-tour=nota]").inner_text().startswith("–"))
    pg.screenshot(path=f"{OUT}/03-inicio-vazio.png", full_page=True)
    # Estudar 10
    pg.click(".miolo >> text=10 perguntas, com explicação")
    for i in range(10):
        pg.wait_for_selector("text=Pergunta %d de 10" % (i + 1))
        pg.locator(".miolo button[aria-pressed]").nth(i % 2).click()
        if i == 0:
            pg.wait_for_selector("[role=status]"); pg.screenshot(path=f"{OUT}/04-pergunta.png")
            ok("feedback com resposta certa aparece", pg.locator("text=A certa é").is_visible())
            ok("explicação com por quê e dica para lembrar", pg.locator("text=Por quê").is_visible() and pg.locator("text=Para lembrar:").is_visible())
        pg.click("button:has-text('Próxima'), button:has-text('Ver meu resultado')")
    pg.wait_for_selector("text=Acertou"); ok("resultado do estudo")
    pg.screenshot(path=f"{OUT}/05-resultado-estudo.png")
    # Prova de treino
    pg.click("nav >> text=Prova de treino")
    pg.wait_for_selector("text=Perguntas da prova"); ok("prova com mapa das 25", pg.locator("aside button[aria-label^='Pergunta']").count() == 25)
    for i in range(25):
        pg.locator(".miolo button[aria-pressed]").nth(0 if i % 4 else 1).click()
        if i < 24: pg.click("button:has-text('Próxima')")
    pg.screenshot(path=f"{OUT}/06-prova.png")
    pg.locator("button:has-text('Terminar a prova')").first.click()
    pg.wait_for_selector("text=Acertou"); 
    t = pg.locator(".miolo").inner_text(); ok("resultado da prova (passou ou não)", "passou" in t or "Ainda não passou" in t)
    pg.screenshot(path=f"{OUT}/07-resultado-prova.png", full_page=True)
    pg.click("text=Mandar no WhatsApp"); ok("cartão de compartilhar", pg.locator("text=Abrir o WhatsApp").is_visible())
    href = pg.get_attribute("a:has-text('Abrir o WhatsApp')", "href"); ok("link wa.me sem número", href.startswith("https://wa.me/?text="))
    pg.screenshot(path=f"{OUT}/08-compartilhar.png")
    pg.click("text=Agora não")
    # Erros, evolução, assuntos
    pg.click("nav >> text=Meus erros"); pg.wait_for_selector("h1:has-text('Meus erros')")
    ok("lista de erros", pg.locator("text=Revisar agora").is_visible()); pg.screenshot(path=f"{OUT}/09-erros.png")
    pg.click("nav >> text=Minha evolução"); pg.wait_for_selector("text=Suas provas de treino")
    ok("gráfico com uma prova", pg.locator("text=passa com 15").is_visible()); pg.screenshot(path=f"{OUT}/10-evolucao.png")
    pg.click("nav >> text=Por assunto"); pg.wait_for_selector("text=Mapa da Espanha"); pg.screenshot(path=f"{OUT}/11-assuntos.png")
    pg.click("nav >> text=Início"); pg.wait_for_selector("text=¡Hola, Maria!")
    pg.screenshot(path=f"{OUT}/12-inicio.png", full_page=True)
    nota_guest = pg.locator(".miolo .gs").first.inner_text()
    # recarregar como visitante mantém
    pg.reload(); pg.wait_for_selector("text=¡Hola, Maria!"); ok("visitante mantém progresso ao recarregar", pg.locator(".miolo .gs").first.inner_text() == nota_guest)
    # Criar conta (leva o progresso)
    pg.click("text=Guardar meu progresso")
    pg.wait_for_selector("text=Criar minha conta")
    pg.screenshot(path=f"{OUT}/13-cadastro.png")
    pg.fill("input[type=email]", EMAIL); pg.fill("input[autocomplete=new-password]", "Teste12345!")
    pg.click("text=Criar minha conta")
    pg.wait_for_selector("text=Progresso guardado", timeout=20000); ok("conta criada e logada")
    pg.wait_for_selector("text=¡Hola, Maria!")
    ok("nota mantida após criar conta", pg.locator(".miolo .gs").first.inner_text() == nota_guest)
    # Ajuda com a nacionalidade desligada no painel: some do site
    ok("chamada de ajuda escondida", pg.locator("text=Quer ajuda para tirar a nacionalidade?").count() == 0)
    pg.goto(BASE + "/#/ajuda"); pg.wait_for_timeout(800)
    ok("#/ajuda volta ao início quando desligado", pg.locator("text=Assessoria para a sua nacionalidade").count() == 0)
    # recarregar logado
    pg.reload(); pg.wait_for_selector("text=Progresso guardado", timeout=20000)
    pg.click("nav >> text=Início"); pg.wait_for_selector("text=¡Hola, Maria!")
    ok("logado mantém progresso ao recarregar", pg.locator(".miolo .gs").first.inner_text() == nota_guest)
    # idioma
    pg.click(".topo-conta"); pg.click("text=English")
    pg.click("nav >> text=Início"); ok("saudação sempre em espanhol (inglês)", pg.locator("text=¡Hola, Maria!").is_visible())
    pg.click(".topo-conta"); pg.click("text=Português")
    pg.screenshot(path=f"{OUT}/15-conta.png")
    # sair e entrar de novo
    pg.click("text=Sair da conta"); pg.wait_for_selector("text=Começar sem cadastro"); ok("sair volta ao login")
    pg.click("text=Continuar com e-mail"); pg.click("text=Já tenho conta")
    pg.fill("input[type=email]", EMAIL); pg.fill("input[autocomplete=current-password]", "Teste12345!")
    pg.click("button[type=submit]:has-text('Entrar')")
    try: pg.wait_for_selector("text=¡Hola, Maria!", timeout=20000)
    except Exception:
        pg.screenshot(path=f"{OUT}/falha-relogin.png", full_page=True); print("URL", pg.url, pg.locator("body").inner_text()[:400]); raise
    ok("entrar com e-mail traz o progresso", pg.locator(".miolo .gs").first.inner_text() == nota_guest)
    # senha errada
    ctx2 = b.new_context(viewport={"width": 390, "height": 844}, locale="pt-BR")
    m = ctx2.new_page(); m.goto(BASE); m.wait_for_selector("text=Começar sem cadastro")
    m.screenshot(path=f"{OUT}/16-celular-login.png", full_page=True)
    m.click("text=Continuar com e-mail"); m.click("text=Já tenho conta")
    m.fill("input[type=email]", EMAIL); m.fill("input[autocomplete=current-password]", "errada123")
    m.click("button[type=submit]:has-text('Entrar')"); m.wait_for_selector("[role=alert]"); ok("senha errada mostra aviso")
    m.fill("input[autocomplete=current-password]", "Teste12345!"); m.click("button[type=submit]:has-text('Entrar')")
    m.wait_for_selector("text=¡Hola, Maria!", timeout=20000)
    guia(m, "celular", completo=True)
    ok("barra de baixo no celular com até 5 botões", 0 < m.locator(".abas button").count() <= 5)
    ok("celular sem rolagem lateral", m.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
    m.click(".abas >> text=Erros"); m.wait_for_selector("h1:has-text('Meus erros')"); ok("aba Erros no celular")
    m.click(".abas >> text=Mais"); m.wait_for_selector(".folha"); m.screenshot(path=f"{OUT}/17b-celular-mais.png")
    m.click(".folha >> text=Por assunto"); m.wait_for_selector("text=Mapa da Espanha"); ok("Mais leva a Por assunto")
    ok("folha fecha ao navegar", m.locator(".folha").count() == 0)
    m.screenshot(path=f"{OUT}/17c-celular-assuntos.png")
    m.click(".abas >> text=Início"); m.wait_for_selector("text=¡Hola, Maria!")
    m.screenshot(path=f"{OUT}/17-celular-inicio.png", full_page=True)
    # Nota: só uma prova de treino, a nota de hoje tem de ser igual à da prova
    c3 = b.new_context(viewport={"width": 1280, "height": 860}, locale="pt-BR"); q = c3.new_page()
    q.on("pageerror", lambda e: errs.append(str(e)))
    q.goto(BASE); q.click("text=Começar sem cadastro"); q.fill("input[placeholder='Seu nome']", "Joana Teste")
    q.fill("#busca-pais", "port"); q.click("button:has-text('Portugal')"); q.click("text=Começar a treinar")
    q.wait_for_selector("text=Olá, Joana!"); guia(q, "nota")
    ok("sem prova: convite para a primeira prova", q.locator("text=Faça sua primeira prova de treino para ver sua nota.").count() == 1)
    q.click("button:has-text('Fazer a primeira prova')"); q.wait_for_selector("text=Perguntas da prova"); ok("botão do cartão abre a prova")
    q.click("nav >> text=Início"); q.wait_for_selector("text=Olá, Joana!")
    q.click("nav >> text=Prova de treino"); q.wait_for_selector("text=Perguntas da prova")
    for i in range(25):
        q.locator(".miolo button[aria-pressed]").nth(i % 2).click()
        if i < 24: q.click("button:has-text('Próxima')")
    q.locator("button:has-text('Terminar a prova')").first.click(); q.wait_for_selector("text=Acertou")
    import re
    txt = q.locator(".miolo").inner_text(); mm = re.search(r"Acertou (\d+)", txt)
    acertos = int(mm.group(1)) if mm else -1
    q.click("nav >> text=Início"); q.wait_for_selector("text=Olá, Joana!")
    nota = q.locator("[data-tour=nota]").inner_text().split()[0]
    ok(f"nota do cartão = nota da última prova ({nota} vs {acertos})", nota == str(acertos))
    ok("cartão diz quando foi a prova", q.locator("text=Prova feita hoje").count() == 1)
    ok("cartão tem botão de nova prova", q.locator("button:has-text('Fazer nova prova')").count() == 1)
    # Estudar depois da prova: a nota do cartão não muda, a estimativa aparece embaixo
    q.click("nav >> text=Estudar"); q.wait_for_selector(".miolo button[aria-pressed]")
    for i in range(10):
        q.locator(".miolo button[aria-pressed]").nth((i + 1) % 2).click()
        q.click("button:has-text('Próxima'), button:has-text('Ver meu resultado')")
    q.wait_for_timeout(500); q.click("nav >> text=Início"); q.wait_for_selector("text=Olá, Joana!")
    ok("estudar depois não muda a nota da prova", q.locator("[data-tour=nota]").inner_text().split()[0] == str(acertos))
    est = q.locator("text=Pelo que você estudou desde então").count()
    ok("estimativa aparece depois de estudar", est == 1)
    print("INFO estimativa visível:", est)
    q.screenshot(path=f"{OUT}/18b-nota-com-estimativa.png", full_page=True)
    q.screenshot(path=f"{OUT}/18-nota-igual-prova.png", full_page=True)
    q.click("nav >> text=Minha evolução"); q.wait_for_selector("text=Suas provas de treino")
    ok("evolução mostra a mesma nota", str(acertos) in q.locator(".miolo").inner_text())
    # Painel de administração
    ADM, SEN = "eurodrigoalmeida+admin@gmail.com", os.environ["MINAC_ADMIN_SENHA"]  # senha da conta de teste, fica fora do git
    c4 = b.new_context(viewport={"width": 1440, "height": 900}, locale="pt-BR"); a = c4.new_page()
    a.on("pageerror", lambda e: errs.append(str(e)))
    a.request.post(SUPA + "/functions/v1/criar-conta", headers={"apikey": KEY, "Content-Type": "application/json"}, data=json.dumps({"email": ADM, "password": SEN}))
    a.goto(BASE); a.click("text=Continuar com e-mail"); a.click("text=Já tenho conta")
    a.fill("input[type=email]", ADM); a.fill("input[autocomplete=current-password]", SEN)
    a.click("button[type=submit]:has-text('Entrar')")
    a.wait_for_selector("text=Pessoas com conta", timeout=20000); ok("admin entra direto no painel")
    ok("admin não vê nada de aluno", a.locator("text=Sua nota hoje").count() == 0 and a.locator("nav >> text=Prova de treino").count() == 0 and a.locator("text=Falta pouco!").count() == 0)
    ok("admin sem guia", a.locator("[aria-labelledby=guia-titulo]").count() == 0)
    a.wait_for_selector("text=Esta semana contra a anterior"); a.wait_for_selector("text=Quem volta"); ok("comparação semanal e retenção")
    a.wait_for_timeout(600); a.screenshot(path=f"{OUT}/20-admin-geral.png", full_page=True)
    for met in ["Pessoas ativas", "Contas novas", "Provas", "Respostas"]:
        a.click(f"[role=radiogroup] >> text={met}")
    a.click("nav.menu >> text=Ao vivo"); a.wait_for_selector("text=Atualiza sozinho"); ok("ao vivo", a.locator(".miolo button:has-text('criou uma conta'), .miolo button:has-text('respondeu')").count() > 0)
    a.screenshot(path=f"{OUT}/20b-admin-aovivo.png", full_page=True)
    a.click("nav.menu >> text=Pessoas"); a.wait_for_selector("input[aria-label='Buscar pessoa']")
    ok("lista de pessoas", a.locator("tbody tr").count() > 1)
    a.fill("input[aria-label='Buscar pessoa']", "Maria"); a.wait_for_timeout(300)
    a.screenshot(path=f"{OUT}/21-admin-pessoas.png", full_page=True)
    a.locator("tbody tr").first.click(); a.wait_for_selector("text=Por assunto", timeout=10000); ok("relatório individual abre")
    a.wait_for_timeout(500); a.screenshot(path=f"{OUT}/22-admin-relatorio.png")
    a.keyboard.press("Escape"); ok("Esc fecha relatório", a.locator("text=RELATÓRIO").count() == 0)
    a.click("nav.menu >> text=Leads"); a.wait_for_selector("span:text-is('Virou cliente')"); ok("quadro de leads")
    a.screenshot(path=f"{OUT}/23-admin-leads.png")
    a.click("nav.menu >> text=Perguntas"); a.wait_for_selector("text=As que mais derrubam"); ok("perguntas mais erradas")
    a.click("nav.menu >> text=Ligar e desligar"); a.wait_for_selector("[role=switch]")
    sw = a.locator("[role=switch][aria-label='Quero ajuda com a nacionalidade']")
    ok("ajuda aparece desligada no painel", sw.get_attribute("aria-checked") == "false")
    ligada = a.locator("[role=switch][aria-label='Assinatura \"by HolaNomad\"']").get_attribute("aria-checked") == "true"
    ok(f"site segue o botão da assinatura ({'ligada' if ligada else 'desligada'})", (pg.locator("[aria-label='Mi Nacionalidad by HolaNomad']").count() > 0) == ligada)
    ev = a.locator("[role=switch][aria-label='Minha evolução']")
    ev.click(); a.wait_for_selector("text=Salvo."); a.wait_for_timeout(500)
    ok("desligar recurso salva", ev.get_attribute("aria-checked") == "false")
    ev.click(); a.wait_for_timeout(1200)
    ok("religar recurso salva", ev.get_attribute("aria-checked") == "true")
    a.click("nav.menu >> text=Exportar"); a.wait_for_selector("text=Baixar planilha"); a.wait_for_function("() => !document.body.innerText.includes('carregando…')")
    a.screenshot(path=f"{OUT}/27-admin-exportar.png", full_page=True)
    for nome in ["Pessoas", "Leads", "Dia a dia (30 dias)", "Perguntas", "Retenção"]:
        with a.expect_download() as dl:
            a.locator(f".miolo div:has(> span > h2:text-is('{nome}')) >> button").click()
        d = dl.value; caminho = f"{OUT}/{d.suggested_filename}"; d.save_as(caminho)
        txt = open(caminho, encoding="utf-8-sig").read()
        ok(f"exporta {nome} ({txt.count(chr(10))} linhas)", txt.count(";") > 2 and txt.count(chr(10)) >= (2 if nome in ("Pessoas", "Perguntas", "Dia a dia (30 dias)") else 1))
    a.reload(); a.wait_for_selector("text=Baixar planilha"); ok("recarregar mantém a seção do painel")
    # não admin não vê o painel
    ok("pessoa comum não vê Painel", pg.locator("nav >> text=Ao vivo").count() == 0)
    pg.goto(BASE + "/#/painel/geral"); pg.wait_for_timeout(1500)
    ok("pessoa comum em #/admin não vê dados", pg.locator("text=Pessoas com conta").count() == 0)
    # Assinatura ligada (simulada: o banco de produção não é alterado)
    def com_assinatura(route):
        resp = route.fetch(); dados = resp.json()
        for f in dados:
            if f.get("key") == "assinatura": f["enabled"] = True
        route.fulfill(response=resp, json=dados)
    for w, h, nome in [(1280, 860, "computador"), (390, 844, "celular")]:
        cx = b.new_context(viewport={"width": w, "height": h}, locale="pt-BR"); px = cx.new_page()
        px.route("**/rest/v1/feature_flags*", com_assinatura)
        px.goto(BASE); px.wait_for_selector("text=by"); ok(f"by HolaNomad aparece com a assinatura ligada ({nome}, login)")
        px.screenshot(path=f"{OUT}/30-assinatura-login-{nome}.png")
        ok(f"foto do login aparece ({nome})", px.evaluate("document.querySelector('.login-foto img').getBoundingClientRect().width") > 300)
        px.click("text=Começar sem cadastro"); px.fill("input[placeholder='Seu nome']", "Ana Teste"); px.fill("#busca-pais", "bras"); px.click("button:has-text('Brasil')"); px.click("text=Começar a treinar")
        px.wait_for_selector("text=Olá, Ana!")
        try: px.wait_for_selector("[aria-labelledby=guia-titulo]", timeout=3000); px.click("text=Pular guia")
        except Exception: pass
        ok(f"by HolaNomad no menu ({nome})", px.locator("[aria-label='Mi Nacionalidad by HolaNomad']:visible").count() >= 1)
        px.screenshot(path=f"{OUT}/31-assinatura-inicio-{nome}.png")
        cx.close()
    # painel no celular
    c5 = b.new_context(viewport={"width": 390, "height": 844}, locale="pt-BR", storage_state=c4.storage_state()); am = c5.new_page()
    am.on("pageerror", lambda e: errs.append(str(e)))
    am.goto(BASE + "/#/painel/geral"); am.wait_for_selector("text=Pessoas com conta", timeout=15000); am.wait_for_timeout(500)
    am.screenshot(path=f"{OUT}/25-admin-celular.png", full_page=True)
    ok("barra do admin com 5 botões do painel", am.locator(".abas button").count() == 5 and am.locator(".abas >> text=Leads").count() == 1)
    am.click(".abas >> text=Mais"); am.click(".folha >> text=Exportar"); am.wait_for_selector("text=Baixar planilha"); ok("Exportar pelo Mais no celular")
    am.screenshot(path=f"{OUT}/28-admin-celular-exportar.png", full_page=True)
    ok("painel no celular sem rolagem lateral (exportar)", am.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
    ok("painel no celular sem rolagem lateral", am.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
    ok("sem erros no console", not errs); print("erros:", errs[:5])
    b.close()
print(json.dumps({"email": EMAIL, "pass": sum(1 for r in results if r[1]), "fail": [r[0] for r in results if not r[1]]}))
