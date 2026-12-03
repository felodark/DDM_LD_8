ishopping — projeto final de laboratório de desenvolvimento ii

o ishopping ajuda a organizar compras domésticas. podes criar planos
solitários ou familiares, gerir artigos e orçamentos, planear compras,
registar o que foi comprado, ver estatísticas e exportar compras fechadas
para csv.

instalar no xampp

1. instala o xampp e inicia o apache e o mysql.
2. copia a pasta `iShopping` para `C:\xampp\htdocs\`.
3. abre o phpmyadmin em `http://localhost/phpmyadmin`.
4. importa `bd/bd.sql`. o script cria a base de dados `ld2_2026`, as tabelas
   e alguns dados de demonstração. atenção: o script apaga e volta a criar
   as tabelas dessa base de dados. usa-o apenas numa instalação limpa ou
   depois de fazer uma cópia de segurança.
5. confirma os dados de ligação em `php/config/db.php`. por defeito, o xampp
   usa o utilizador `root` sem password; altera-os se a tua instalação for
   diferente.
6. abre `http://localhost/iShopping/`. a aplicação encaminha-te para o login.

contas de demonstração

- username: `ana` — password: `1234`
- username: `rui` — password: `1234`

estas contas servem apenas para testar localmente. também podes criar uma
conta nova no ecrã de login.

atualizar uma base de dados antiga

não importes `bd/bd.sql` por cima de uma base de dados que queiras preservar:
o script recria as tabelas. faz primeiro uma cópia de segurança e confirma
quais as colunas e tabelas que já existem. os scripts abaixo são migrações
para versões antigas; executa apenas as que ainda não foram aplicadas, uma
vez cada, pela ordem indicada:

1. `bd/migracao_multiplos_planos.sql` — associa utilizadores a vários planos.
2. `bd/migracao_auditoria_catalogo.sql` — guarda quem criou ou alterou tipos
   e artigos.
3. `bd/migracao_data_aquisicao.sql` — guarda a data de aquisição dos itens.
4. `bd/migracao_convites_e_eliminacao_planos.sql` — ativa convites e permite
   ao criador remover um plano da aplicação.
5. `bd/migracao_catalogo_por_plano.sql` — separa tipos e artigos por plano e
   desativa a adesão por código.

as migrações não são um substituto para uma cópia de segurança. não as voltes
a executar se as respetivas alterações já estiverem na base de dados. os
tipos e artigos antigos sem plano mantêm-se guardados e aparecem como registos
antigos, apenas para leitura; não são atribuídos automaticamente a um plano.

como testar

entra com uma das contas de demonstração ou cria uma conta. na página inicial,
cria ou escolhe um plano. num plano familiar, o outro utilizador tem de aceitar
o convite antes de passar a partilhá-lo. depois podes criar tipos e artigos,
definir um orçamento, planear uma compra, registar aquisições e fechá-la.
consulta as estatísticas e exporta as compras fechadas em csv.

estrutura do projeto

- `pages/` — páginas e formulários da aplicação.
- `css/` — estilos e regras para ecrãs pequenos.
- `js/` — interação das páginas e comunicação com a api.
- `php/api/` — operações da aplicação no servidor.
- `php/includes/` — funções partilhadas e validações.
- `php/config/db.php` — ligação à base de dados.
- `bd/bd.sql` — esquema e dados para uma instalação limpa.
- `bd/migracao_*.sql` — atualizações para bases de dados antigas.
- `docs/` — relatório e manual de utilização, a incluir na entrega.

elementos do grupo

- Brena Picado - 2025175
- Rúben Santos - 2025045
