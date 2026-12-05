"""Semeia uma carreira com o primeiro dia concluído para QAs que não testam o iniciante.
O QA da carreira inicial (qa_carreira_inicial.py) começa do zero e não usa este helper.
"""
import json

INTRO = ['f0-tutorial', 'f0-02-energia', 'f0-03-imagem', 'f0-04-audio',
         'f0-05-conversor', 'f0-06-captura', 'f0-07-transmissao', 'f0-08-avaliacao']
OPERATOR = ['b1-gravacao', 'b2-reuniao']

INTRO_CAREER = {
    'version': 2, 'xp': 3000, 'money': 0, 'cards': 1,
    'phases': {pid: {'bestStars': 3, 'bestProfit': 0, 'plays': 1} for pid in INTRO + OPERATOR},
}


def seed_intro(pg):
    """Instala a carreira antes de qualquer navegação da página."""
    pg.add_init_script("localStorage.setItem('onair-carreira-v1', %s);" % json.dumps(json.dumps(INTRO_CAREER)))
