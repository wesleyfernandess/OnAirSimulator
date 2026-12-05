"""QA histórico do tutorial do assistente.

O tutorial antigo virou a etapa A1 da carreira inicial; a cobertura completa
(A1, erro, conclusão, persistência e promoção na A8) fica em qa_carreira_inicial.py.
Este arquivo mantém o comando antigo funcionando.
"""
import os, runpy

alvo = os.path.join(os.path.dirname(__file__), 'qa_carreira_inicial.py')
runpy.run_path(alvo, run_name='__main__')
