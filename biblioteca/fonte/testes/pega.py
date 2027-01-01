# Escolhe um livro na tela própria, como uma pessoa faria.
def pega(g,campo,livro):
    g.locator(f'[data-a=pegal][data-v="{campo.strip("#")}"]').click();g.wait_for_selector('#escolhe.on');g.locator(f'#escolhe [data-a=ee][data-v="{livro}"]').click();g.wait_for_timeout(350)
def naFila(g,*ids):
    g.locator('#folha [data-a=fa]').click();g.wait_for_selector('#escolhe.on')
    for i in ids: g.locator(f'#escolhe [data-a=ee][data-v="{i}"]').click()
    g.locator('[data-a=eusa]').click();g.wait_for_timeout(350)
