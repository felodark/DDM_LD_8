ishopping — projeto final de laboratório de desenvolvimento ii

o ishopping é uma aplicação para organizar compras domésticas e gerir
orçamentos. permite criar planos solitários ou familiares, convidar outros
utilizadores, gerir tipos de artigo e artigos, definir orçamentos mensais,
planear listas de compras, registar aquisições, fechar compras, consultar
estatísticas, receber sugestões de apoio à decisão e exportar as compras
fechadas para csv.

cada plano funciona como um espaço independente. os tipos de artigo, artigos,
orçamentos e compras de um plano não são apresentados nos outros planos da
mesma conta.

funcionalidades principais

- autenticação de utilizadores e controlo de sessão;
- criação e gestão de planos solitários e familiares;
- convites pendentes, aceites ou recusados;
- gestão de tipos de artigo e artigos por plano;
- definição de orçamentos mensais;
- planeamento de compras previstas e compra de artigos adicionais;
- fecho de compras e consulta do histórico;
- estatísticas mensais, percentagens de artigos previstos e sugestões;
- exportação das compras fechadas para CSV;
- área exclusiva de administração para gerir contas de utilizadores.

requisitos

- xampp com apache, mysql/mariadb e php 8;
- um navegador atual, como chrome, edge ou firefox;
- phpMyAdmin, incluído no xampp.

a aplicação é executada no servidor local do xampp e não necessita de ligação
à internet depois de instalada.

instalação no xampp

1. extrai o ficheiro zip entregue e copia a pasta `iShopping` para
   `C:\xampp\htdocs\`.
2. abre o xampp control panel e inicia os serviços **apache** e **mysql**.
3. abre o phpmyadmin em `http://localhost/phpmyadmin`.
4. no separador **importar**, seleciona o ficheiro `iShopping/bd/bd.sql` e
   clica em **executar**.
5. confirma os dados de ligação em `php/config/db.php`. por defeito, o xampp
   usa o utilizador `root` sem password; altera os valores se a instalação
   for diferente.
6. abre `http://localhost/iShopping/`. a aplicação encaminha-te para o login.

o ficheiro `bd/bd.sql` cria a base de dados `ld2_2026`, as tabelas, as relações
e alguns dados de demonstração. atenção: o script apaga e volta a criar as
tabelas dessa base de dados. usa-o apenas numa instalação limpa ou depois de
fazer uma cópia de segurança. não o importes por cima da base de dados que
estás a usar no desenvolvimento.

numa instalação limpa não é necessário executar as migrações descritas mais
abaixo, porque `bd/bd.sql` já contém a estrutura mais recente.

contas de demonstração

- username: `ana` — password: `1234`
- username: `rui` — password: `1234`
- username: `admin` — password: `admin` (conta de administração)

estas contas servem para testar localmente. a conta `admin` entra diretamente
na área de gestão de utilizadores e não apresenta os planos, as compras ou os
orçamentos da aplicação normal. também podes criar uma conta nova no ecrã de
login.

como testar a aplicação

1. inicia sessão com `ana` / `1234` ou cria uma conta nova.
2. na página inicial, cria um plano solitário ou familiar. num plano familiar,
   pesquisa o outro utilizador e envia o convite. o convidado deve aceitar o
   convite antes de poder utilizar o plano.
3. entra no plano e cria tipos de artigo e artigos.
4. define o orçamento do mês atual em **orçamentos**.
5. em **planeamento**, cria uma compra e adiciona os artigos previstos.
6. abre o **modo compra**, indica as quantidades adquiridas e os preços
   unitários. podes também adicionar artigos não previstos.
7. confirma o gasto e o orçamento disponível e fecha a compra.
8. abre **estatísticas** para consultar os resumos, as percentagens de artigos
   previstos e não previstos e as sugestões de apoio à decisão.
9. em **planeamento**, exporta as compras fechadas para csv. o ficheiro inclui
   apenas as compras fechadas do plano ativo e utiliza ponto e vírgula como
   separador.

para testar a administração, inicia sessão com `admin` / `admin`. a área de
gestão de utilizadores permite listar, criar, editar, desativar e apagar
contas de teste.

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
6. `bd/migracao_conta_admin.sql` — acrescenta o tipo de conta administrador.

as migrações não são um substituto para uma cópia de segurança. não as voltes
a executar se as respetivas alterações já estiverem na base de dados. os tipos
e artigos antigos sem plano mantêm-se guardados na base de dados, mas não são
apresentados nos planos nem são atribuídos automaticamente a um plano.

estrutura do projeto

- `pages/` — páginas e formulários da aplicação.
- `css/` — estilos, animações e regras para ecrãs pequenos.
- `js/` — interação das páginas e comunicação com a api.
- `php/api/` — operações da aplicação no servidor.
- `php/includes/` — funções partilhadas, autenticação e validações.
- `php/config/db.php` — ligação à base de dados.
- `bd/bd.sql` — esquema e dados de demonstração para uma instalação limpa.
- `bd/migracao_*.sql` — atualizações para bases de dados antigas.
- `docs/manual-utilizador.docx` — manual de utilização para a entrega.
- `docs/` — inclui o relatório de acompanhamento do projeto na versão final
  entregue.

tecnologias utilizadas

- HTML5 e CSS3;
- JavaScript no navegador;
- PHP 8 e PDO;
- MySQL/MariaDB;
- Apache/XAMPP.

elementos do grupo

- Grupo 8
- Brena Picado - 2025175
- Rúben Santos - 2025045

links do projeto

- GitHub: https://github.com/brenap18/DDM_LD_D8
- Jira: https://my-team-u1upoxez.atlassian.net/jira/software/projects/LD2/summary
