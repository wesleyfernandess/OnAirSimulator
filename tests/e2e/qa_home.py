"""Compatibilidade: a QA da home passou a usar o contrato de cinco áreas.

O arquivo canônico é `qa_home_ia.py`; este módulo apenas o reexecuta para que
comandos e pipelines antigos continuem funcionando.
"""
from qa_home_ia import *  # noqa: F401,F403
