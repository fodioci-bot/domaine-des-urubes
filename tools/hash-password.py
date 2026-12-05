#!/usr/bin/env python3
"""Génère admin/auth.json pour la connexion de démonstration de l'admin.

Le mot de passe n'est jamais écrit dans le dépôt : seuls un sel aléatoire et un hash
PBKDF2-SHA256 (200 000 itérations) sont enregistrés.

Utilisation :
    DEMO_ADMIN_PASSWORD='nouveau mot de passe' python3 tools/hash-password.py
    python3 tools/hash-password.py            # demande le mot de passe sans l'afficher
    python3 tools/hash-password.py --email autre@exemple.com

Puis commit de admin/auth.json (sur github.com ou en ligne de commande).
"""
import argparse, base64, getpass, hashlib, json, os, secrets, sys
from pathlib import Path

ITERATIONS = 200_000
KEY_LENGTH = 32

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--email', default='admin@ouroubes.example', help='e-mail autorisé (défaut : admin@ouroubes.example)')
    ap.add_argument('--out', default=str(Path(__file__).resolve().parent.parent / 'admin' / 'auth.json'))
    args = ap.parse_args()

    pw = os.environ.get('DEMO_ADMIN_PASSWORD') or getpass.getpass('Mot de passe (non affiché) : ')
    if not pw:
        sys.exit('Mot de passe vide : rien n’a été écrit.')
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac('sha256', pw.encode('utf-8'), salt, ITERATIONS, KEY_LENGTH)
    data = {
        '_lisezmoi': 'Connexion de démonstration (vérifiée dans le navigateur) : elle ne protège pas réellement les données. Contient seulement un sel et un hash, jamais le mot de passe. Régénérer avec tools/hash-password.py.',
        'email': args.email.strip().lower(),
        'algo': 'PBKDF2-SHA256',
        'iterations': ITERATIONS,
        'keyLength': KEY_LENGTH,
        'salt': base64.b64encode(salt).decode(),
        'hash': base64.b64encode(digest).decode(),
    }
    Path(args.out).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'admin/auth.json écrit pour {data["email"]} ({ITERATIONS} itérations). Le mot de passe n’a pas été enregistré.')

if __name__ == '__main__':
    main()
