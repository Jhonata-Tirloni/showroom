Tem voado HTML's pra todo canto por ai? 



Percebi que a sensação do HTML tem saído um pouco fora do controle kkk



Várias pessoas do meio corporativo criando HTML pra tudo: de dashboards até análises descritivas, tudo com IA Gen.  Sinceramente, o problema não é (ainda) a criação disso, mas a falta de governança gerada, além de que tudo isso sai voando pelo Teams, Slack, e-mail e sabe Deus onde mais. 



Pensando nisso, criei o Showroom, um aplicativo simples que permite que usuários subam esses HTML's direto nele, criando uma rota na aplicação, permitindo compartilhar o link gerado, ao invés do arquivo HTML.



Isso gera:

* Governança: Agora os arquivos não ficam soltos por ai, sem saber pra quem foi e quem tem usado;

* Compartilhamento: Nada de precisar ficar gerando e enviando link pra todo mundo, toda vez que for atualizar o arquivo;

* Versionamento: Sempre que você mudar algo no seu HTML do coração, da pra subir no portal novamente, e ele já atualiza e cria um histórico, pra vc voltar caso de ruim.

* Segurança: Só quem tem acesso a plataforma consegue acessar, e o admin consegue ver e ajustar tudo que for necessário. Tem também tabelas de auditoria, pra saber quem fez o que, ou acessou o que. 



Por padrão a aplicação usa um .SQLite pra salvar tudo e deixar descomplicado pro deploy, mas, da pra configurar instâncias de PostgreSQL e MongoDB, pra deixar mais organizado e devidamente configurado, caso queira, direto na aplicação!



Se quiser usar, só clonar: