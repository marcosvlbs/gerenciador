# Gerenciador de Arquivos

App de gerenciamento de arquivos feito com **Tauri + React**.  
Interface em React/HTML/CSS, backend em Rust lendo o disco de verdade.

## Como gerar o .deb pelo GitHub (sem precisar do PC)

### 1. Crie o repositório
- Acesse github.com → botão **New repository**
- Nome: `meu-gerenciador`
- Deixe **público**
- Clique em **Create repository**

### 2. Suba os arquivos
Na página do repositório vazio, clique em **uploading an existing file**  
e suba todos os arquivos deste projeto mantendo a estrutura de pastas.

> Estrutura obrigatória:
> ```
> .github/workflows/build.yml
> src/main.jsx
> src/App.jsx
> src-tauri/src/main.rs
> src-tauri/Cargo.toml
> src-tauri/build.rs
> src-tauri/tauri.conf.json
> package.json
> vite.config.js
> index.html
> ```

### 3. Aguarde o build
Após o upload, vá em **Actions** no menu do repositório.  
Você verá o workflow "Build .deb" rodando automaticamente.  
Leva cerca de **10-15 minutos** na primeira vez (Rust é lento pra compilar).

### 4. Baixe o .deb
Quando terminar (ícone verde ✅):
- Clique no workflow concluído
- Role até **Artifacts**
- Baixe **gerenciador-deb**
- Extraia o .zip e instale o .deb:

```bash
sudo dpkg -i gerenciador-de-arquivos_0.1.0_amd64.deb
```

## Desenvolvimento local (quando tiver PC com Linux)

```bash
# instalar dependências
npm install

# rodar em modo dev (abre janela do app)
npm run tauri dev

# gerar .deb
npm run tauri build
```

## Estrutura do projeto

```
src/
  App.jsx          ← toda a interface React
  main.jsx         ← entry point

src-tauri/
  src/main.rs      ← backend Rust (lê arquivos, deleta, etc)
  Cargo.toml       ← dependências Rust
  tauri.conf.json  ← configurações do app (nome, janela, permissões)
  build.rs         ← script de build obrigatório

.github/
  workflows/
    build.yml      ← automação que gera o .deb no GitHub
```

## Como adicionar funcionalidades

**No React** (`src/App.jsx`): modifica a interface  
**No Rust** (`src-tauri/src/main.rs`): adiciona comandos de sistema

Exemplo — para adicionar "criar pasta":

```rust
// em main.rs
#[tauri::command]
fn criar_pasta(path: String) -> Result<(), String> {
    fs::create_dir_all(&path)
        .map_err(|e| format!("Erro: {}", e))
}
```

```js
// em App.jsx
await invoke("criar_pasta", { path: "/home/marcos/NovaPasta" });
```
