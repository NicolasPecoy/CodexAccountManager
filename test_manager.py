import unittest
from unittest.mock import Mock
from manager import command,launch
class Tests(unittest.TestCase):
    def test_work(self): self.assertEqual(command('work')[-2:],['-Profile','work'])
    def test_personal(self): self.assertEqual(command('personal')[-2:],['-Profile','personal'])
    def test_invalid(self):
        with self.assertRaises(ValueError): command('other')
    def test_runner(self):
        runner=Mock(); self.assertIs(launch('personal',runner),runner.return_value); self.assertEqual(runner.call_args.args[0],command('personal'))
    def test_failure(self):
        runner=Mock(side_effect=OSError('failure'))
        with self.assertRaises(OSError): launch('work',runner)
if __name__=='__main__': unittest.main()
