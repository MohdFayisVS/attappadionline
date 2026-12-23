import io, pathlib, subprocess, sys, tarfile, tempfile, unittest
SCRIPT = pathlib.Path(__file__).with_name("unpack-release.py")
class ExtractionTests(unittest.TestCase):
    def invoke(self, extras=None):
        with tempfile.TemporaryDirectory() as d:
            path=pathlib.Path(d); archive=path/"r.tar.gz"; target=path/"out";target.mkdir()
            files={"dist/index.html":b"ok","server-dist/server.js":b"ok","package.json":b"{}","package-lock.json":b"{}","RELEASE_SHA":b"a"*40}
            with tarfile.open(archive,"w:gz") as t:
                for name,content in files.items():
                    member=tarfile.TarInfo(name);member.size=len(content);t.addfile(member,io.BytesIO(content))
                for member,body in (extras or []):
                    member.size=len(body);t.addfile(member,io.BytesIO(body))
            result=subprocess.run([sys.executable,str(SCRIPT),str(archive),str(target)],capture_output=True,text=True)
            self.assertFalse((path/"escape").exists())
            return result
    def test_good_release(self):
        self.assertEqual(self.invoke().returncode,0)
    def test_path_traversal(self):
        self.assertNotEqual(self.invoke([(tarfile.TarInfo("dist/../../escape"),b"x")]).returncode,0)
    def test_secret_in_archive(self):
        self.assertNotEqual(self.invoke([(tarfile.TarInfo(".env"),b"x")]).returncode,0)
    def test_symlink(self):
        t=tarfile.TarInfo("dist/link");t.type=tarfile.SYMTYPE;t.linkname="/etc/passwd"
        self.assertNotEqual(self.invoke([(t,b"")]).returncode,0)
    def test_duplicate(self):
        self.assertNotEqual(self.invoke([(tarfile.TarInfo("dist/index.html"),b"x")]).returncode,0)
if __name__=="__main__": unittest.main()
