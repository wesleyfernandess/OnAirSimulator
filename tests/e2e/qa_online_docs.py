"""Verificação estática da documentação online (sem Supabase, sem rede).

Uso:
    python tests/e2e/qa_online_docs.py

Checa:
- existência dos quatro documentos;
- links relativos entre eles;
- marcadores de status (nada de online implementado);
- chaves atuais do localStorage documentadas;
- cobertura dos temas obrigatórios (OTP, RLS, STRIDE, LGPD, etc.);
- ausência de segredos, URLs de projeto e e-mails reais.

Não substitui o QA real descrito em docs/online/qa-plan.md.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs" / "online"

FILES = ["README.md", "security.md", "local-setup.md", "qa-plan.md"]

REQUIRED = {
    "README.md": [
        "Nenhum projeto Supabase foi criado",
        "Projetado, não implementado",
        "onair-carreira-v1",
        "onair-fase-atual",
        "onair-bancada-",
        "onair-academia-bancada-",
        "onair-academia-v1",
        "onair-sandbox-bancada-v1",
        "onair-sos-v1",
        "onair-layout-v1",
        "regie-montagem-v1",
        "Ranking validado no servidor",
        "OTP",
        "LGPD",
        "SMTP",
    ],
    "security.md": [
        "STRIDE",
        "XP",
        "dinheiro",
        "acesso cruzado",
        "service role",
        "payload",
        "replay",
        "XSS",
        "e-mail",
        "OTP",
        "LGPD",
        "RLS",
        "Edge Functions",
    ],
    "local-setup.md": [
        "não executado",
        "SMTP",
        "service role",
        "migração",
        "supabase db push",
        "anon",
        "RLS",
    ],
    "qa-plan.md": [
        "não executado",
        "dois usuários",
        "dois navegadores",
        "RLS",
        "ranking",
        "modo visitante",
        "offline",
        "duplicad",
        "OTP",
        "XSS",
    ],
}

LINK_RE = re.compile(r"\[[^\]]+\]\(([^)]+)\)")

SECRET_PATTERNS = [
    ("JWT", re.compile(r"eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}")),
    ("URL de projeto Supabase", re.compile(r"https?://[a-z0-9-]+\.supabase\.co", re.I)),
    ("connection string com senha", re.compile(r"(?:postgres|postgresql)://[^\s<>\"']+:[^\s<>\"']+@", re.I)),
    ("token sbp_", re.compile(r"\bsbp_[A-Za-z0-9]{10,}")),
    ("segredo sb_secret_", re.compile(r"\bsb_secret_[A-Za-z0-9_-]{8,}")),
    ("chave privada", re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----")),
    ("service_role com valor", re.compile(r"service_role\s*=\s*['\"]?[A-Za-z0-9_-]{20,}", re.I)),
]

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[A-Za-z]{2,}")

results: list[tuple[bool, str, str]] = []


def check(name: str, ok: bool, info: str = "") -> None:
    results.append((bool(ok), name, info))
    print(("OK    " if ok else "FALHA ") + name + (f"  [{info}]" if info else ""))


def read_doc(name: str) -> str:
    path = DOCS / name
    if not path.is_file():
        check(f"documento existe: {name}", False, str(path))
        return ""
    text = path.read_text(encoding="utf-8", errors="replace")
    check(f"documento tem conteúdo: {name}", len(text) > 1500, f"{len(text)} bytes")
    return text


def check_links(name: str, text: str) -> None:
    for target in LINK_RE.findall(text):
        raw = target.strip()
        if raw.startswith(("http://", "https://", "mailto:", "#")):
            continue
        rel = raw.split("#", 1)[0]
        if not rel:
            continue
        resolved = (DOCS / rel).resolve()
        check(f"link relativo em {name}: {raw}", resolved.is_file(), str(resolved))


def check_required(name: str, text: str) -> None:
    low = text.lower()
    for token in REQUIRED[name]:
        check(f"{name} cobre: {token}", token.lower() in low)


def check_secrets(name: str, text: str) -> None:
    for label, pattern in SECRET_PATTERNS:
        match = pattern.search(text)
        check(f"{name} sem segredo ({label})", match is None, match.group(0)[:40] if match else "")
    match = EMAIL_RE.search(text)
    check(f"{name} sem e-mail real", match is None, match.group(0) if match else "")


def main() -> int:
    check("diretório docs/online existe", DOCS.is_dir(), str(DOCS))

    texts: dict[str, str] = {}
    for name in FILES:
        texts[name] = read_doc(name)

    for name, text in texts.items():
        if text:
            check_links(name, text)
            check_required(name, text)
            check_secrets(name, text)

    # O README é o índice: precisa apontar para os três documentos operacionais.
    if texts.get("README.md"):
        for target in ("security.md", "local-setup.md", "qa-plan.md"):
            check(f"README aponta para {target}", target in texts["README.md"])

    failed = [r for r in results if not r[0]]
    print()
    print(f"{len(results) - len(failed)}/{len(results)} verificações passaram.")
    if failed:
        print("Falhas:")
        for _, name, info in failed:
            print(f"- {name}" + (f" [{info}]" if info else ""))
        return 1
    print("Documentação estática OK (nenhum teste de Supabase foi executado).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
