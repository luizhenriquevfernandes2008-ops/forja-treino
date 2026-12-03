# Forja 💪

App de acompanhamento de treinos (Expo / React Native), em português, com visual escuro e esportivo. Todos os dados ficam só no aparelho.

## O que tem

- **Questionário inicial**: objetivo, medidas, idade, nível, local, dias, dieta e limitações → plano semanal gerado automaticamente.
- **Plano editável**: trocar, adicionar, remover e reordenar exercícios (as mudanças sobrevivem quando o plano é refeito), treino avulso.
- **Progressão de carga**: carga inicial estimada pelo perfil, progressão dupla, ajuste pelo esforço de cada série, semana leve (deload) automática e sugestão de subir de nível.
- **Treino guiado**: descanso com vibração e notificação, check-in do dia (sono/dor/energia → treino leve), anotações por exercício, calculadora de anilhas, alongamento guiado no fim.
- **85 exercícios** com fotos (free-exercise-db, domínio público), vídeos do YouTube e passo a passo.
- **Cardio e timer HIIT**, contador de água e proteína.
- **Progresso**: calendário, recordes, conquistas, medidas, fotos de evolução e peso.
- **Identidade visual**: foto de perfil, 12 cores, 6 fundos, 5 fontes, 3 estilos de destaque e 8 temas prontos.

## Baixar e instalar no celular (Android)

1. No celular, abra a página **Releases** deste repositório (lado direito da página inicial) e baixe o `Forja.apk` da versão mais recente.
   O arquivo também está na pasta [`apk/`](apk/Forja.apk) do repositório.
2. Abra o arquivo baixado e permita "instalar apps desta fonte" quando o Android pedir.
3. Pronto: o app funciona sozinho, sem precisar do PC. Requer Android 7.0 ou mais novo (64 bits).

> O repositório é privado: para baixar pelo celular, entre na sua conta do GitHub no navegador do celular (ou no app do GitHub).

## Rodar

```bash
npm install
npx expo start          # Expo Go no celular (QR code)
npx expo start --web    # no navegador
```

No Windows, o atalho `Abrir Forja.bat` inicia o servidor e abre o navegador.

## Gerar o APK (Android)

```bash
npx eas-cli login
npx eas-cli build -p android --profile preview
```

O perfil `preview` do `eas.json` gera um `.apk` para instalar direto no celular.
