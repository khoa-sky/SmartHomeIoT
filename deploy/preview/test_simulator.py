import unittest
import simulator as sim

class Simulator(unittest.TestCase):
    def setUp(self): sim.scenario('normal',0)
    def test_contract(self):
        self.assertEqual(set(sim.snapshot(1)),set('temp hum soil flame fireAlert pir pirLocked rain servoAngle servoMode lightOn redLedOn pumpOn pumpLocked pumpCount'.split()))
    def test_commands(self):
        sim.command('LIGHT','ON',1)
        self.assertTrue(sim.snapshot(1)['lightOn'])
        sim.command('PIR_LOCK','LOCK',1)
        self.assertFalse(sim.snapshot(1)['lightOn'])
        sim.command('PIR_LOCK','UNLOCK',1)
        sim.command('SERVO','AUTO',1)
        sim.scenario('rain',2)
        self.assertEqual(sim.snapshot(3)['servoAngle'],165)
        sim.command('PUMP','START',3)
        self.assertTrue(sim.snapshot(4)['pumpOn'])
        self.assertFalse(sim.snapshot(6)['pumpOn'])
        sim.command('ALARM_TEST','ON',7)
        self.assertTrue(sim.snapshot(8)['redLedOn'])
        self.assertFalse(sim.snapshot(10)['redLedOn'])
    def test_events(self):
        sim.scenario('fire',1)
        self.assertTrue(sim.snapshot(2)['fireAlert'])
        self.assertFalse(sim.snapshot(22)['fireAlert'])
        sim.scenario('pause',23)
        self.assertIsNone(sim.snapshot(70))
        self.assertIsNotNone(sim.snapshot(104))
        self.assertFalse(sim.scenario('unknown',104))

if __name__=='__main__': unittest.main()
